import nodemailer, { Transporter } from 'nodemailer';
import logger from '../utils/logger';
import validateEnv from '../utils/validateEnv';
import { ManuscriptStatus } from '../Manuscript_Submission/models/manuscript.model';
import {
  submissionConfirmationTemplate,
  authorCredentialsTemplate,
} from '../templates/emails';

validateEnv();

class EmailService {
  private transporter: Transporter;
  private frontendUrl: string;
  private emailFrom: string;

  constructor() {
    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASS
    ) {
      throw new Error(
        'SMTP configuration must be defined in environment variables'
      );
    }

    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '465'),
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    this.frontendUrl = process.env.FRONTEND_URL || '';
    this.emailFrom = process.env.EMAIL_FROM || '';

    if (!this.frontendUrl || !this.emailFrom) {
      throw new Error(
        'FRONTEND_URL and EMAIL_FROM must be defined in environment variables'
      );
    }
  }

  private getManuscriptStatusUpdateSubject(
    status: ManuscriptStatus,
    manuscriptTitle: string
  ): string {
    if (status === ManuscriptStatus.APPROVED) {
      return `Congratulations! Your Manuscript "${manuscriptTitle}" Has Been Accepted`;
    } else if (status === ManuscriptStatus.REJECTED) {
      return `Update on Your Manuscript Submission: Decision Made for "${manuscriptTitle}"`;
    } else {
      return `Update on your Manuscript Submission: ${manuscriptTitle}`;
    }
  }

  async sendSubmissionConfirmationEmail(
    to: string,
    name: string,
    manuscriptTitle: string,
    isRevision = false
  ): Promise<void> {
    const subject = isRevision
      ? 'Confirmation of Manuscript Revision'
      : 'Confirmation of Manuscript Submission';
    const loginUrl = `${this.frontendUrl}/author/login`;

    try {
      await this.transporter.sendMail({
        from: this.emailFrom,
        to,
        subject,
        html: submissionConfirmationTemplate(
          name,
          manuscriptTitle,
          loginUrl,
          isRevision
        ),
      });
      logger.info(`Submission confirmation email sent to: ${to}`);
    } catch (error) {
      logger.error(
        'Failed to send submission confirmation email:',
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error; // Re-throw the error to be caught by the controller
    }
  }

  async sendAuthorCredentialsEmail(
    email: string,
    name: string,
    password: string
  ): Promise<void> {
    const loginUrl = `${this.frontendUrl}/author/login`;

    try {
      await this.transporter.sendMail({
        from: this.emailFrom,
        to: email,
        subject: 'Your UBJH Author Account Credentials',
        html: authorCredentialsTemplate(name, email, password, loginUrl),
      });
      logger.info(`Author credentials email sent to: ${email}`);
    } catch (error) {
      logger.error(
        'Failed to send author credentials email:',
        error instanceof Error ? error.message : 'Unknown error'
      );
    }
  }
}

export default new EmailService();

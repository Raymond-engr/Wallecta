/* eslint-disable max-lines */
import { Request, Response } from 'express';
import Manuscript, {
  ManuscriptStatus,
} from '../Manuscript_Submission/models/manuscript.model';
import {
  NotFoundError,
  UnauthorizedError,
  BadRequestError,
} from '../utils/customErrors';
import asyncHandler from '../utils/asyncHandler';
import logger from '../utils/logger';
import User, { IUser } from '../model/user.model';
import Review from '../Review_System/models/review.model';
import emailService from '../services/email.service';
import {
  getFacultyDepartmentData,
  isFacultyInCluster,
} from '../utils/facultyClusters';
import { PipelineStage } from 'mongoose';

interface IManuscriptQuery {
  status?: string;
  isArchived?: boolean;
}

interface IPaginationOptions {
  page: number;
  limit: number;
  sort: Record<string, 1 | -1>;
}

interface IManuscriptResponse {
  success: boolean;
  count?: number;
  totalPages?: number;
  currentPage?: number;
  message?: string;
  data?: any;
}

interface IStatisticsResponse {
  success: boolean;
  data: {
    total: number;
    byStatus: Record<string, number>;
  };
}

interface AdminAuthenticatedRequest extends Request {
  user: {
    id: string;
    role: string;
  };
}

class AdminController {
  // Get all manuscripts with pagination and filtering

  // Get manuscript by ID
  getManuscriptById = asyncHandler(
    async (req: Request, res: Response<IManuscriptResponse>): Promise<void> => {
      const user = (req as AdminAuthenticatedRequest).user;
      if (user.role !== 'admin') {
        throw new UnauthorizedError(
          'You do not have permission to access this resource'
        );
      }

      const { id } = req.params;

      const manuscript = await Manuscript.findById(id).populate(
        'submitter coAuthors',
        'name email assignedFaculty faculty institution'
      );

      if (!manuscript) {
        throw new NotFoundError('Manuscript not found');
      }

      logger.info(`Admin ${user.id} retrieved manuscript ${id}`);

      res.status(200).json({
        success: true,
        data: manuscript,
      });
    }
  );

  // Get manuscript statistics
  getManuscriptStatistics = asyncHandler(
    async (req: Request, res: Response<IStatisticsResponse>): Promise<void> => {
      const user = (req as AdminAuthenticatedRequest).user;
      if (user.role !== 'admin') {
        throw new UnauthorizedError(
          'You do not have permission to access this resource'
        );
      }

      const totalManuscripts = await Manuscript.countDocuments();

      const statusCounts = await Manuscript.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]);

      const statusStats: Record<string, number> = {};
      statusCounts.forEach((item) => {
        statusStats[item._id] = item.count;
      });

      logger.info(`Admin ${user.id} retrieved manuscript statistics`);

      res.status(200).json({
        success: true,
        data: {
          total: totalManuscripts,
          byStatus: statusStats,
        },
      });
    }
  );

  searchManuscripts = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const user = (req as AdminAuthenticatedRequest).user;
      if (user.role !== 'admin') {
        throw new UnauthorizedError(
          'You do not have permission to access this resource'
        );
      }

      const { query, limit = 20 } = req.query;

      if (!query || typeof query !== 'string' || query.trim().length < 2) {
        res.status(400).json({
          success: false,
          message: 'Search query must be at least 2 characters',
          data: [],
        });
        return;
      }

      const searchRegex = new RegExp(query.trim(), 'i');

      // Search in manuscripts (title) and populate submitter info
      const manuscripts = await Manuscript.find({
        $or: [{ title: searchRegex }],
        isArchived: false,
      })
        .populate('submitter', 'name email assignedFaculty')
        .limit(parseInt(limit as string, 10))
        .select('_id title status createdAt submitter')
        .lean();

      // Also search for users (authors) and get their manuscripts
      const users = await User.find({
        $or: [{ name: searchRegex }, { email: searchRegex }],
        role: 'author',
      })
        .select('_id name email assignedFaculty')
        .limit(parseInt(limit as string, 10))
        .lean();

      // Get manuscripts for matched users
      const userManuscripts = await Manuscript.find({
        submitter: { $in: users.map((u) => u._id) },
        isArchived: false,
      })
        .populate('submitter', 'name email assignedFaculty')
        .select('_id title status createdAt submitter')
        .limit(parseInt(limit as string, 10))
        .lean();

      // Combine and deduplicate results
      const allManuscripts = [...manuscripts, ...userManuscripts];
      const uniqueManuscripts = Array.from(
        new Map(allManuscripts.map((m) => [m._id.toString(), m])).values()
      );

      // Get review counts for each manuscript
      const manuscriptsWithReviews = await Promise.all(
        uniqueManuscripts.map(async (manuscript) => {
          const reviewCount = await Review.countDocuments({
            manuscript: manuscript._id,
          });
          return {
            ...manuscript,
            assignedReviewerCount: reviewCount,
          };
        })
      );

      logger.info(
        `Admin ${user.id} performed search: "${query}" - ${manuscriptsWithReviews.length} results`
      );

      res.status(200).json({
        success: true,
        count: manuscriptsWithReviews.length,
        data: manuscriptsWithReviews,
      });
    }
  );
}

export default new AdminController();

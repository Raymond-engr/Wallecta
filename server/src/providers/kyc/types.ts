export type KycResult = {
  status: 'VERIFIED' | 'REJECTED' | 'PENDING';
  providerRef: string;
  reason?: string;
};

type Person = { firstName: string; lastName: string; dateOfBirth?: string };

export type KycProvider = {
  /** Matches the NIN holder to the name and date of birth the user gave. */
  verifyNin(input: Person & { nin: string }): Promise<KycResult>;
  verifyBvn(input: Person & { bvn: string }): Promise<KycResult>;
  /** Government ID plus a selfie liveness check (Tier 2). `PENDING` means a person must review it. */
  verifyDocument(
    input: Person & {
      idType: 'PASSPORT' | 'DRIVERS_LICENSE' | 'NIN' | 'BVN';
      idNumber: string;
      documentUrl: string;
      selfieUrl: string;
    }
  ): Promise<KycResult>;
};

let memoryAccessToken: string | null = null;

export const tokenStorage = {
  getAccessToken: () => memoryAccessToken,
  setAccessToken: (token: string | null) => {
    memoryAccessToken = token;
  },
  clear: () => {
    memoryAccessToken = null;
  },
};

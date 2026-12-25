type Shape = {
  d1: {
    databaseId: string;
  };
};

export const PROD = {
  d1: {
    // Replace this with the ID of your own D1 database before deploying.
    databaseId: "00000000-0000-0000-0000-000000000000",
  },
} as const satisfies Shape;

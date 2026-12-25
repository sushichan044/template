import { useRouteLoaderData } from "react-router";

import type { Route } from "../../.react-router/types/app/+types/root";

export const useRootLoaderData = (): Route.ComponentProps["loaderData"] => {
  // oxlint-disable-next-line typescript/no-non-null-assertion
  return useRouteLoaderData("root")!;
};

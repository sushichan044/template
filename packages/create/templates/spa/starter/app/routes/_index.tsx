import type { Route } from "./+types/_index";

export const meta: Route.MetaFunction = () => [{ title: "__REPOSITORY__" }];

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold">Hello</h1>
    </main>
  );
}

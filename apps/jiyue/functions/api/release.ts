import { fetchLatestJiyueRelease } from "../../../../packages/ui/src/lib/release";

export const onRequestGet = async () => {
  const { release, live } = await fetchLatestJiyueRelease();
  return new Response(JSON.stringify(release), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": live
        ? "public, max-age=300, s-maxage=600"
        : "public, max-age=60, s-maxage=60",
    },
  });
};

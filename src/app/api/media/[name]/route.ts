import { contentTypeFor, readImage } from "@/lib/media/storage";

// Serves photos uploaded in admin. Names are random and checked against a
// strict pattern, so nothing outside the upload folder can be read.
export async function GET(_request: Request, ctx: RouteContext<"/api/media/[name]">) {
  const { name } = await ctx.params;
  const file = await readImage(name);
  if (!file) {
    return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": contentTypeFor(name),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

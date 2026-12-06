import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentMember } from "@/lib/members/dal";

/** Issues a short-lived token so any active member can upload their profile photo directly to Blob storage. */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => {
        const me = await currentMember();
        if (!me || me.status !== "active") throw new Error("Active members only.");
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
          maximumSizeInBytes: 5 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Upload failed." }, { status: 400 });
  }
}

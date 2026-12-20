import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { currentMember, isLeader } from "@/lib/members/dal";

/** Hands a leader's browser a short-lived token to upload a large file (book audio) straight to private Blob storage. */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => {
        const me = await currentMember();
        if (!me || me.status !== "active" || !isLeader(me)) throw new Error("Leaders only.");
        return {
          allowedContentTypes: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "video/mp4", "video/quicktime", "video/webm"],
          maximumSizeInBytes: 1024 * 1024 * 1024,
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

import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import {
  createProject,
  getOrCreateDefaultProjectByUserId,
  getProjectsByUserId,
} from "@/lib/db/queries";
import { ChatSDKError } from "@/lib/errors";

const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export async function GET() {
  const session = await auth();

  if (!session?.user) {
    return new ChatSDKError("unauthorized:chat").toResponse();
  }

  let projects = await getProjectsByUserId({ userId: session.user.id });

  if (projects.length === 0) {
    await getOrCreateDefaultProjectByUserId({ userId: session.user.id });
    projects = await getProjectsByUserId({ userId: session.user.id });
  }

  return Response.json(projects, { status: 200 });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return new ChatSDKError("unauthorized:chat").toResponse();
  }

  try {
    const json = await request.json();
    const { name } = createProjectSchema.parse(json);

    const created = await createProject({
      userId: session.user.id,
      name,
    });

    return Response.json(created, { status: 200 });
  } catch (_error) {
    return new ChatSDKError("bad_request:api").toResponse();
  }
}

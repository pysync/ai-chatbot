import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import {
  deleteProjectById,
  getProjectById,
  updateProjectNameById,
} from "@/lib/db/queries";
import { ChatSDKError } from "@/lib/errors";

const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;

  const session = await auth();
  if (!session?.user) {
    return new ChatSDKError("unauthorized:chat").toResponse();
  }

  try {
    const json = await request.json();
    const { name } = updateProjectSchema.parse(json);

    const updated = await updateProjectNameById({
      id,
      userId: session.user.id,
      name,
    });

    if (!updated) {
      return new ChatSDKError("not_found:api").toResponse();
    }

    return Response.json(updated, { status: 200 });
  } catch (_error) {
    return new ChatSDKError("bad_request:api").toResponse();
  }
}

export async function DELETE(
  _request: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;

  const session = await auth();
  if (!session?.user) {
    return new ChatSDKError("unauthorized:chat").toResponse();
  }

  const existing = await getProjectById({ id, userId: session.user.id });
  if (!existing) {
    return new ChatSDKError("not_found:api").toResponse();
  }

  const deleted = await deleteProjectById({ id, userId: session.user.id });
  return Response.json(deleted, { status: 200 });
}

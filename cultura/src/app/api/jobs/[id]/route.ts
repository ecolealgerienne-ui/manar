import { db } from "@/lib/db";
import { handle, HttpError, json } from "@/lib/http";
import { runningJob } from "@/lib/topics";

export const GET = handle(async (_request: Request, context: { params: Promise<{ id: string }> }) => {
  const id = (await context.params).id;
  let job = await db.generationJob.findUnique({ where: { id } });
  if (!job) throw new HttpError(404, "Tâche introuvable.");
  if (job.status === "RUNNING") {
    await runningJob(job.topicId); // libère une tâche abandonnée
    job = await db.generationJob.findUniqueOrThrow({ where: { id } });
  }
  return json({ status: job.status, step: job.step, level: job.level, error: job.error });
});

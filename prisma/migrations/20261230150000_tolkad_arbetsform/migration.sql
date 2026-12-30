-- Sant när arbetsformen är läst ur annonstexten i stället för angiven av källan.
ALTER TABLE "Job" ADD COLUMN "workplaceInferred" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "Programme" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    CONSTRAINT "Programme_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Programme_name_key" ON "Programme"("name");

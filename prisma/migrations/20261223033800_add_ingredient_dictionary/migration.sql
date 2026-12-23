-- CreateTable
CREATE TABLE "ingredient_dictionary" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT,
    "default_unit" TEXT NOT NULL DEFAULT 'g',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ingredient_dictionary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ingredient_dictionary_name_key" ON "ingredient_dictionary"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ingredient_dictionary_slug_key" ON "ingredient_dictionary"("slug");

-- CreateIndex
CREATE INDEX "ingredient_dictionary_category_idx" ON "ingredient_dictionary"("category");

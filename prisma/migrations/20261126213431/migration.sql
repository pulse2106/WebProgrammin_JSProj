/*
  Warnings:

  - Made the column `nextSceneId` on table `Choice` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Choice" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "text" TEXT NOT NULL,
    "sceneId" INTEGER NOT NULL,
    "nextSceneId" INTEGER NOT NULL,
    CONSTRAINT "Choice_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "Scene" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Choice_nextSceneId_fkey" FOREIGN KEY ("nextSceneId") REFERENCES "Scene" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Choice" ("id", "nextSceneId", "sceneId", "text") SELECT "id", "nextSceneId", "sceneId", "text" FROM "Choice";
DROP TABLE "Choice";
ALTER TABLE "new_Choice" RENAME TO "Choice";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

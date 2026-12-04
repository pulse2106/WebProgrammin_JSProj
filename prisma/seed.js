import { prisma } from "../backend/db_client.js";
import * as db from '../backend/db_operations.js';

await prisma.playthrough.deleteMany({})
await prisma.story.deleteMany({})
await prisma.scene.deleteMany({})
await prisma.choice.deleteMany({})

const scene_intro = await db.createScene("You hastily close the door behind you. Your breath settles, when a sense of uneasiness takes over. It's time to get out.")
const scene_entryway = await db.createScene("Before your eyes is a humble dim entryway. In the dark, you make out an office desk and a passage further into the apartment.")
const scene_desk = await db.createScene("Your hands slide across papers and stationary. A little bright note stands out: \"maybe, maybe not.\"")
const scene_livingroom = await db.createScene("The living room. A faint glint of light reaches you through the window on the left. You feel better, before the anxiety clenches your chest once more. As it grows stronger, your eyes adapt to light and spot a door in front of you.")
const scene_exit1 = await db.createScene("You rush towards it and pull the handle. This time you'll leave for good.")
const scene_stay1 = await db.createScene("\"What am I running from?\" - a thought crosses your head. ")
const scene_exit2 = await db.createScene("After some evaluation, you deduce it's clearly not safe to just stay. You continue towards the door.")
const scene_stay2 = await db.createScene("You're not sure. Is it something I can't deal with? Fully adapted to light, the apartment now stands before you in it's unkept state. \"Maybe I should clean up here first.\"")

const choice_lookaround = await db.createChoice("Look around", scene_intro.id, scene_entryway.id)
const choice_inspectthedesk = await db.createChoice("Inspect the desk", scene_entryway.id, scene_desk.id)
const choice_gofurther = await db.createChoice("Go further", scene_entryway.id, scene_livingroom.id)
const choice_nothingtosee = await db.createChoice("Nothing else to see here", scene_desk.id, scene_livingroom.id)
const choice_exit1 = await db.createChoice("Exit", scene_livingroom.id, scene_exit1.id)
const choice_stay1 = await db.createChoice("Stay", scene_livingroom.id, scene_stay1.id)
const choice_exit2 = await db.createChoice("Better not to test", scene_stay1.id, scene_exit2.id)
const choice_stay2 = await db.createChoice("Stay", scene_stay1.id, scene_stay2.id)
const choice_enter1 = await db.createChoice("Enter", scene_exit1.id, scene_intro.id)
const choice_enter2 = await db.createChoice("Enter", scene_exit2.id, scene_intro.id)

const scene_ids = [scene_intro.id, scene_entryway.id, scene_desk.id, scene_livingroom.id, scene_exit1.id, scene_stay1.id, scene_exit2.id, scene_stay2.id]

await db.createStory("Default", "A base story", scene_ids, scene_intro.id)
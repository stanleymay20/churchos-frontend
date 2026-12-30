# Backlog

Top item first. Move finished work to the handover, not here.

1. **The Bread of the Morning (Exodus 16), first playable scene** at `/episodes/manna`. The rules are done and tested (`src/data/scenario.manna.ts`). Needs: camp in the wilderness of Sin (no Mount Sinai, no tabernacle), manna on the ground, a jar and an omer measure, four people in a tent, dawn, heat and night, a way to gather by hand, the choice to keep some, the next morning, sixth day and Sabbath. A reading version. Add it to the registry when it can be played (that makes 23).
2. Take what both scenes share out of `src/story/engine.ts` (visitor movement, picking up, captions, sound, VR and AR) into parts a new scene can use. Existing tests must keep passing. Do this with item 1, not before it.
3. `npm run scene:new -- --id <id>`: files, checks and tests for a new scene, always marked "not reviewed". Prove it on Solomon's temple and on Creation.
4. Solomon's temple: research, measurements from 1 Kings 6-7, asset list. It opens only after Stanley approves the workshop.
5. Creation: design a scene with no people and no workshop.
6. Coverage of all 66 books. Crucifixion and resurrection are missing from the 22. Proposal waits in FOUNDER_DECISIONS.
7. The metalworker's hammer: find a source, or replace the handle with a hand-held stone.
8. Evidence entries for the furnishings of the tabernacle.
9. Fingers that grip, less stiff sleeves, faces.
10. Backend: separation between churches, export and deletion (needs no owner decision to write, only to deploy).

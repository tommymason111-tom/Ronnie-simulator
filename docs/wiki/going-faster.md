# Going faster (the owner, 1 January 2027)

> I need you to work quicker on these, work on 5 ways to speed up each you've been working on characters all day. Can use more computers if needed

## What was slow (1 January)
- **Arms, all sixteen people:** tested one after another on the one machine builders share. On GitHub's machines, two people to a job, the same checks took under 3 minutes (`ci-arms1`): two faults left, not the long list it was taken for.
- **Bodies:** three groups on three branches, each waiting for the arms before being joined. They join without the arms.
- **Guns:** thirteen in one queue.
- **Release checks:** several long tests in one job, so the last ones hit the 75-minute limit. One test to a job: most are done in 2 to 4 minutes.
- **Tests that were out of date** (the garden's old shadow map, its old sun, a hit before the guest could see) cost as long as real faults. Ask first: did this release change what it's testing?

## From now on
| Job | Five ways it goes quicker |
|---|---|
| Characters | 1. one computer joins all sixteen now. 2. checks for everybody at once, a job a person. 3. films for everybody at once, a job a person. 4. finished bodies are never made again when branches join. 5. one list of faults, worst first: mend what shows on a phone, leave the rest |
| Arms | 1. everybody tested at once. 2. only the person and movement being mended is run here. 3. new bodies tested before they're joined (a throwaway merge, `git merge-tree` and `commit-tree`). 4. the film comes before the polishing. 5. if faults pile up they're shared out by person |
| Guns | 1. three computers. 2. shape the next while the last one's painting. 3. ten faults mended in one round, not one a round. 4. saved holds once, at the end. 5. films without hands until the arms are in |
| Kick About | 1. joined to the next update before the owner's yes. 2. the whole test list at once. 3. iPhone and Android together. 4. ten faults in one round. 5. arms and bodies left to the computers doing them |
| Releases | 1. one test to a job. 2. today's game tested next to the update. 3. a test that's out of date is put right, not chased. 4. notes, time and undo ready before the last check. 5. old runs cancelled: GitHub gives about 20 machines at once, shared by everybody |

Not to be cut to save time: quality, the owner's look before anything new goes live, or the three rounds on each gun.

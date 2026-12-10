# inbox report

One screen component (`src/screens/inbox/InboxApprovals.vue`, route `/app/home/approvals`) serves every INBOX.1 and INBOX.3.1 frame; the state comes from data (`?state=empty|loading|validation|offline` previews for review). Items: real draft Purchase/Sales Orders (Submit through the API); design sample items and the "Your authority" card only with flag `inbox`; empty state with the flag off.

| Code                                | Node                               | Status | Notes                                                                                              |
| ----------------------------------- | ---------------------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| INBOX.1 default                     | 20:5                               | done   | flag `inbox` for sample items                                                                      |
| INBOX.1 empty                       | 20:333                             | done   | empty state from layout                                                                            |
| INBOX.1 loading                     | 20:521                             | done   | skeleton cards                                                                                     |
| INBOX.1 partial                     | 20:704                             | done   | selected and handled items change the list                                                         |
| INBOX.1 validation                  | 20:982                             | done   | banner preview only (no reject-reason API)                                                         |
| INBOX.1 offline                     | 20:2122                            | done   | banner and queued chip behind `offlineQueue`                                                       |
| INBOX.3.1 phone list                | 20:3216                            | done   | same component, responsive layout from InboxPage                                                   |
| INBOX.1 blocked / waiting / success | 20:1269, 20:1554, 20:1837          | done   | red, but route shared with the built screen: over-limit "Send to Claire", "Waiting on" chip, toast |
| INBOX.2 (4 frames)                  | 20:2414, 20:2616, 20:2794, 20:3004 | shell  | placeholder, no code                                                                               |
| INBOX.3.2, 3.3, 3.2 offline         | 20:3323, 20:3425, 20:3506          | shell  | placeholder, no code (`/app/home/approvals/:id`)                                                   |

Flags added: none (reused `inbox`, `offlineQueue`). API gaps: `api-gaps.md` `## inbox`. Component requests: none.

Open visual differences: the header shows "Waiting on you (3)" instead of the design's "3 items" chip and has no "Oldest waiting since..." line (InboxPage layout is locked); tertiary card buttons render grey, the design uses brand text (MButton). Compared against the Figma screenshot from the MCP (cache PNGs were absent) for the default frame only; other states and the 390 px phone layout were not compared.

Escalations: none.

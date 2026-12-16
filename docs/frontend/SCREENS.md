# Screens checklist

Generated from `screens.json` (Figma file `icOgMeRvKmXekC7hJDA84w`). 267 screens: 48 green, 141 orange, 78 red. Expected 267 / 48 / 141 / 78: matches.

Status: `todo`, `wip`, `done`, `shell` (red, layout only), `blocked`. Packages build in this order: foundation, setup, buying, selling, assets, stock, manufacturing, projects, accounts, stock-operations, inbox, reports.

## foundation (30)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `22:119` | IA.1.1 Shell, desktop 1440 | default | orange | `/app/home` |  |
| done | `22:302` | IA.1.2 Shell, desktop 1280 folded | default | orange | `/app/home` |  |
| done | `22:449` | IA.1.3 Go to (Ctrl+K) open | default | orange | `(overlay) Go to` |  |
| done | `22:662` | IA.1.4 Avatar menu open | default | orange | `(overlay) Avatar menu` |  |
| shell | `22:859` | IA.1.5 Company switcher open | default | red | `(overlay) Company switcher` |  |
| done | `22:1032` | IA.1.6 New request menu open | default | orange | `(overlay) New request menu` |  |
| done | `22:1236` | IA.1.7 Shell, tablet 1180 | default | orange | `/app/home` |  |
| done | `22:1374` | IA.1.8 Shell, phone 390 | default | orange | `/app/home` |  |
| done | `18:5` | HOME.1 Home for Marc (System Manager) | default | orange | `/app/home` | Marc (System Manager) |
| done | `18:269` | HOME.2 Home for Claire (Finance Manager) | default | orange | `/app/home` | Claire (Finance Manager) |
| done | `18:513` | HOME.3 Home for Emily (Accounts) | default | orange | `/app/home` | Emily (Accounts) |
| done | `18:727` | HOME.4 Home for Raj (Approver) | default | orange | `/app/home` | Raj (Approver) |
| done | `18:970` | HOME.5 Home for Sophie (Purchasing) | default | orange | `/app/home` | Sophie (Purchasing) |
| done | `18:1188` | HOME.6 Home for Jordan (Warehouse) | default | orange | `/app/home` | Jordan (Warehouse) |
| done | `18:1405` | HOME.7 Home for Daniel (Sales) | default | orange | `/app/home` | Daniel (Sales) |
| done | `19:1019` | HOME.8 Home for Grace (Sales Manager) | default | orange | `/app/home` | Grace (Sales Manager) |
| done | `19:1233` | HOME.9 Home for Olivia (Projects) | default | orange | `/app/home` | Olivia (Projects) |
| done | `19:1408` | HOME.10 Home for Priya (Shop floor lead) | default | green | `/app/home` | Priya (Shop floor lead) |
| done | `19:1575` | HOME.11 Home for Tom (Shop floor) | default | green | `/app/home` | Tom (Shop floor) |
| done | `19:1729` | HOME.12 Home for Aisha (Site staff) | default | orange | `/app/home` | Aisha (Site staff) |
| done | `19:1839` | HOME.13 Home for Liam (Warehouse) | default | orange | `/app/home` | Liam (Warehouse) |
| done | `19:1935` | HOME.14 Home for Ana (Maintenance) | default | green | `/app/home` | Ana (Maintenance) |
| done | `19:2032` | HOME.3 Home for Emily (Accounts) | empty | orange | `/app/home` | Emily (Accounts) |
| done | `19:2181` | HOME.3 Home for Emily (Accounts) | loading | orange | `/app/home` | Emily (Accounts) |
| done | `19:2334` | HOME.3 Home for Emily (Accounts) | partially filled | orange | `/app/home` | Emily (Accounts) |
| done | `19:2499` | HOME.3 Home for Emily (Accounts) | validation error | orange | `/app/home` | Emily (Accounts) |
| shell | `19:2673` | HOME.3 Home for Emily (Accounts) | blocked by rule | red | `/app/home` | Emily (Accounts) |
| shell | `19:2854` | HOME.3 Home for Emily (Accounts) | waiting on someone | red | `/app/home` | Emily (Accounts) |
| done | `19:3037` | HOME.3 Home for Emily (Accounts) | success | orange | `/app/home` | Emily (Accounts) |
| done | `19:3221` | HOME.3 Home for Emily (Accounts) | offline, queued | orange | `/app/home` | Emily (Accounts) |

## setup (8)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `27:5` | SET.1.1 Set up a company | default | orange | `/app/settings/company` |  |
| done | `27:229` | SET.2.1 Give a person access | default | orange | `/app/settings/people` |  |
| shell | `27:432` | SET.2.2 Authority schedule | default | red | `/app/settings/authority` |  |
| shell | `27:646` | SET.3.1 Migrate from the old system | default | red | `/app/settings/migration` |  |
| shell | `27:885` | SET.3.2 Import and fix rows | default | red | `/app/settings/migration/import` |  |
| shell | `27:1101` | SET.4.1 See who changed what | default | red | `/app/settings/activity` |  |
| done | `27:1302` | SET.4.2 Module settings | default | orange | `/app/settings/modules` |  |
| done | `31:804` | SET.5.1 Edit setup records | default | orange | `/app/settings/setup-records` |  |

## buying (30)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `10:5` | P2P.1.1 Ask to buy something | default | orange | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| shell | `10:372` | P2P.1.2 Approve a purchase request | default | red | `/app/buying/requests/:id/approve` | Aisha (field) and Raj (approver) |
| shell | `10:626` | P2P.1.3 Request approved | default | red | `/app/buying/requests/:id` | Aisha (field) and Raj (approver) |
| done | `10:846` | P2P.1.1 Ask to buy something | empty | orange | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| done | `10:1093` | P2P.1.1 Ask to buy something | loading | orange | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| done | `10:1319` | P2P.1.1 Ask to buy something | partially filled | orange | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| done | `10:1603` | P2P.1.1 Ask to buy something | validation error | orange | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| shell | `10:1898` | P2P.1.1 Ask to buy something | blocked by rule | red | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| shell | `10:2234` | P2P.1.1 Ask to buy something | waiting on someone | red | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| shell | `10:2566` | P2P.1.1 Ask to buy something | success | red | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| done | `10:2898` | P2P.1.1 Ask to buy something | offline, queued | orange | `/app/buying/requests/new` | Aisha (field) and Raj (approver) |
| done | `11:1707` | P2P.2.1 Order what was approved | default | green | `/app/buying/ready-to-order` | Sophie (Purchasing), Raj (Approver) |
| done | `11:1993` | P2P.2.2 Compare supplier quotes | default | orange | `/app/buying/supplier-quotes/compare` | Sophie (Purchasing), Raj (Approver) |
| done | `11:2275` | P2P.2.3 Create a purchase order | default | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| done | `11:2604` | P2P.2.4 Purchase order sent | default | orange | `/app/buying/purchase-orders/:id` | Sophie (Purchasing), Raj (Approver) |
| done | `11:2822` | P2P.2.3 Create a purchase order | empty | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| done | `11:3077` | P2P.2.3 Create a purchase order | loading | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| done | `11:3311` | P2P.2.3 Create a purchase order | partially filled | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| shell | `11:3586` | P2P.2.3 Create a purchase order | validation error | red | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| shell | `11:3891` | P2P.2.3 Create a purchase order | blocked by rule | red | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| done | `11:4225` | P2P.2.3 Create a purchase order | waiting on someone | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| done | `11:4555` | P2P.2.3 Create a purchase order | success | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| done | `11:4887` | P2P.2.3 Create a purchase order | offline, queued | orange | `/app/buying/purchase-orders/new` | Sophie (Purchasing), Raj (Approver) |
| shell | `13:10051` | P2P.6.1 Verify a supplier bank change | default | red | `/app/buying/suppliers/:id/bank-change` | Claire |
| shell | `13:10319` | P2P.6.1 Verify a supplier bank change | validation error | red | `/app/buying/suppliers/:id/bank-change` | Claire |
| shell | `13:10551` | P2P.6.1 Verify a supplier bank change | blocked by rule | red | `/app/buying/suppliers/:id/bank-change` | Claire |
| shell | `13:10826` | P2P.6.1 Verify a supplier bank change | success | red | `/app/buying/suppliers/:id/bank-change` | Claire |
| done | `13:11330` | P2P.7.2 Book the supplier credit | default | green | `/app/buying/supplier-credits/new` | Jordan, Emily |
| done | `20:5549` | PHONE.3.1 Ask for something from site | default | orange | `/app/buying/requests/new` | Aisha |
| done | `20:5670` | PHONE.3.2 My requests | default | orange | `/app/home/my-requests` | Aisha |

## selling (26)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `14:5` | O2C.1.1 Quote a customer | default | orange | `/app/sales/quotes/new` | Daniel (Sales), Claire (credit) |
| done | `14:309` | O2C.1.2 Take a sales order | default | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:666` | O2C.1.3 Order confirmed | default | orange | `/app/sales/orders/:id` | Daniel (Sales), Claire (credit) |
| done | `14:876` | O2C.1.2 Take a sales order | empty | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:1127` | O2C.1.2 Take a sales order | loading | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:1357` | O2C.1.2 Take a sales order | partially filled | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:1700` | O2C.1.2 Take a sales order | validation error | red | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:1974` | O2C.1.2 Take a sales order | blocked by rule | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:2330` | O2C.1.2 Take a sales order | waiting on someone | red | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:2684` | O2C.1.2 Take a sales order | success | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `14:3037` | O2C.1.2 Take a sales order | offline, queued | orange | `/app/sales/orders/new` | Daniel (Sales), Claire (credit) |
| done | `15:3160` | O2C.3.1 Invoice what was dispatched | default | orange | `/app/sales/ready-to-invoice` | Grace (Sales Manager / billing) |
| done | `15:3406` | O2C.3.2 Send a customer invoice | default | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:3638` | O2C.3.2 Send a customer invoice | empty | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:3853` | O2C.3.2 Send a customer invoice | loading | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:4072` | O2C.3.2 Send a customer invoice | partially filled | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:4302` | O2C.3.2 Send a customer invoice | validation error | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| shell | `15:4536` | O2C.3.2 Send a customer invoice | blocked by rule | red | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| shell | `15:4777` | O2C.3.2 Send a customer invoice | waiting on someone | red | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:5014` | O2C.3.2 Send a customer invoice | success | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:5253` | O2C.3.2 Send a customer invoice | offline, queued | orange | `/app/sales/invoices/new` | Grace (Sales Manager / billing) |
| done | `15:6749` | O2C.5.1 Take back goods and credit the customer | default | green | `/app/sales/returns/new` |  |
| done | `15:6969` | O2C.5.2 Credit issued | default | green | `/app/sales/credits/:id` |  |
| done | `15:7146` | O2C.6.1 Take an order in the US company | default | orange | `/app/sales/orders/new` |  |
| shell | `26:1919` | CRM.1.1 Work the pipeline | default | red | `/app/sales/pipeline` |  |
| shell | `26:2161` | SUP.1.1 Resolve a customer issue | default | red | `/app/sales/issues` |  |

## assets (8)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `26:5` | FA.1.1 See the asset register | default | green | `/app/assets` | Claire |
| done | `26:282` | FA.1.2 Register an asset from a purchase | default | orange | `/app/assets/new` | Claire |
| done | `26:518` | FA.1.3 Post depreciation | default | green | `/app/assets/depreciation` | Claire |
| done | `26:692` | FA.2.1 Log a repair | default | green | `/app/assets/repairs/new` |  |
| done | `26:866` | FA.2.2 Sell or scrap an asset | default | green | `/app/assets/:id/dispose` |  |
| done | `26:2355` | MNT.1.1 Plan maintenance | default | green | `/app/assets/maintenance` |  |
| done | `26:2574` | MNT.1.2 Record a maintenance visit | default | green | `/app/assets/maintenance/visits/new` |  |
| done | `20:7462` | PHONE.7.2 Fix and close a stop | default | green | `/app/assets/stops/:id` | Tom and Ana |

## stock (53)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `12:3525` | P2P.3.1 See what is arriving today | default | green | `/app/stock/arriving` | Jordan (Warehouse) |
| done | `12:3796` | P2P.3.2 Receive goods against an order | default | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:4087` | P2P.3.3 Goods received | default | orange | `/app/stock/goods-received/:id` | Jordan (Warehouse) |
| done | `12:4289` | P2P.3.2 Receive goods against an order | empty | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:4532` | P2P.3.2 Receive goods against an order | loading | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:4760` | P2P.3.2 Receive goods against an order | partially filled | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| shell | `12:5051` | P2P.3.2 Receive goods against an order | validation error | red | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:5313` | P2P.3.2 Receive goods against an order | blocked by rule | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:5611` | P2P.3.2 Receive goods against an order | waiting on someone | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:5905` | P2P.3.2 Receive goods against an order | success | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `12:6201` | P2P.3.2 Receive goods against an order | offline, queued | orange | `/app/stock/receive/:orderId` | Jordan (Warehouse) |
| done | `13:11108` | P2P.7.1 Return goods to a supplier | default | green | `/app/stock/returns/new` | Jordan, Emily |
| done | `16:5` | INV.1.1 Move stock | default | green | `/app/stock/move/new` | Jordan |
| done | `16:283` | INV.1.1 Move stock | empty | green | `/app/stock/move/new` | Jordan |
| done | `16:489` | INV.1.1 Move stock | loading | green | `/app/stock/move/new` | Jordan |
| done | `16:697` | INV.1.1 Move stock | partially filled | green | `/app/stock/move/new` | Jordan |
| done | `16:943` | INV.1.1 Move stock | validation error | green | `/app/stock/move/new` | Jordan |
| done | `16:1177` | INV.1.1 Move stock | blocked by rule | green | `/app/stock/move/new` | Jordan |
| shell | `16:1436` | INV.1.1 Move stock | waiting on someone | red | `/app/stock/move/new` | Jordan |
| done | `16:1693` | INV.1.1 Move stock | success | green | `/app/stock/move/new` | Jordan |
| shell | `16:1950` | INV.1.1 Move stock | offline, queued | orange | `/app/stock/move/new` | Jordan |
| done | `16:2210` | INV.2.1 Count stock | default | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| done | `16:2471` | INV.2.1 Count stock | empty | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| done | `16:2679` | INV.2.1 Count stock | loading | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| done | `16:2886` | INV.2.1 Count stock | partially filled | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| done | `16:3144` | INV.2.1 Count stock | validation error | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| shell | `16:3364` | INV.2.1 Count stock | blocked by rule | red | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| shell | `16:3633` | INV.2.1 Count stock | waiting on someone | red | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| done | `16:3898` | INV.2.1 Count stock | success | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| done | `16:4165` | INV.2.1 Count stock | offline, queued | orange | `/app/stock/count` | Liam (counter), Jordan (Stock Manager), Claire |
| shell | `16:4435` | INV.3.1 Review reorder suggestions | default | red | `/app/stock/reorder` | Jordan (Stock Manager) |
| done | `16:4695` | INV.4.1 Trace a batch or serial | default | green | `/app/stock/trace` |  |
| shell | `16:4923` | INV.4.2 See valuation updates | default | red | `/app/stock/valuation-updates` |  |
| done | `20:3591` | PHONE.1.1 Scan to receive | default | green | `/app/stock/receive` | Jordan |
| done | `20:3674` | PHONE.1.2 Count each line | default | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:3777` | PHONE.1.3 Received | default | orange | `/app/stock/goods-received/:id` | Jordan |
| done | `20:3857` | PHONE.1.2 Count each line | empty | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:3944` | PHONE.1.2 Count each line | loading | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4035` | PHONE.1.2 Count each line | partially filled | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4138` | PHONE.1.2 Count each line | validation error | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4244` | PHONE.1.2 Count each line | blocked by rule | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4354` | PHONE.1.2 Count each line | waiting on someone | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4464` | PHONE.1.2 Count each line | success | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4572` | PHONE.1.2 Count each line | offline, queued | orange | `/app/stock/receive/:orderId` | Jordan |
| done | `20:4689` | PHONE.2.1 Count a bin | default | orange | `/app/stock/count` | Liam |
| done | `20:4784` | PHONE.2.1 Count a bin | empty | orange | `/app/stock/count` | Liam |
| done | `20:4868` | PHONE.2.1 Count a bin | loading | orange | `/app/stock/count` | Liam |
| done | `20:4955` | PHONE.2.1 Count a bin | partially filled | orange | `/app/stock/count` | Liam |
| done | `20:5048` | PHONE.2.1 Count a bin | validation error | orange | `/app/stock/count` | Liam |
| shell | `20:5148` | PHONE.2.1 Count a bin | blocked by rule | red | `/app/stock/count` | Liam |
| shell | `20:5248` | PHONE.2.1 Count a bin | waiting on someone | red | `/app/stock/count` | Liam |
| done | `20:5348` | PHONE.2.1 Count a bin | success | orange | `/app/stock/count` | Liam |
| done | `20:5446` | PHONE.2.1 Count a bin | offline, queued | orange | `/app/stock/count` | Liam |

## manufacturing (13)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `25:5` | MFG.1.1 Plan what to make | default | green | `/app/production/plan` | Priya |
| done | `25:270` | MFG.1.2 Release a work order | default | green | `/app/production/work-orders/:id/release` | Priya |
| done | `25:529` | MFG.2.1 Watch the line | default | green | `/app/production/shop-floor` |  |
| done | `25:771` | MFG.2.2 Finish a work order | default | green | `/app/production/work-orders/:id/finish` |  |
| done | `25:968` | MFG.3.1 Send work to a subcontractor | default | green | `/app/production/subcontracting/send` |  |
| done | `25:1177` | MFG.3.2 Receive from the subcontractor | default | green | `/app/production/subcontracting/receive` |  |
| done | `25:1397` | MFG.4.1 Define how a product is made | default | green | `/app/production/boms/new` |  |
| done | `20:6439` | PHONE.6.1 Record output on a job | default | green | `/app/production/job-cards/:id` | Tom |
| done | `20:6633` | PHONE.6.1 Record output on a job | validation error | green | `/app/production/job-cards/:id` | Tom |
| done | `20:6814` | PHONE.6.1 Record output on a job | blocked by rule | green | `/app/production/job-cards/:id` | Tom |
| done | `20:6995` | PHONE.6.1 Record output on a job | success | green | `/app/production/job-cards/:id` | Tom |
| done | `20:7174` | PHONE.6.1 Record output on a job | offline, queued | orange | `/app/production/job-cards/:id` | Tom |
| done | `20:7360` | PHONE.7.1 Report a stop | default | orange | `/app/production/stops/new` | Tom and Ana |

## projects (10)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `26:1056` | PRJ.1.1 Run a project | default | orange | `/app/projects/:id` | Olivia |
| done | `26:1303` | PRJ.1.2 Approve time | default | orange | `/app/projects/time/approve` | Olivia |
| done | `26:1520` | PRJ.1.3 Bill a project milestone | default | green | `/app/projects/:id/bill` | Olivia |
| done | `26:1693` | PRJ.2.1 Approve expense claims | default | orange | `/app/projects/expense-claims` |  |
| done | `20:5770` | PHONE.4.1 Snap a receipt | default | orange | `/app/projects/expense-claims/new` | Aisha |
| done | `20:5887` | PHONE.4.1 Snap a receipt | validation error | orange | `/app/projects/expense-claims/new` | Aisha |
| shell | `20:6003` | PHONE.4.1 Snap a receipt | blocked by rule | red | `/app/projects/expense-claims/new` | Aisha |
| done | `20:6119` | PHONE.4.1 Snap a receipt | success | orange | `/app/projects/expense-claims/new` | Aisha |
| done | `20:6233` | PHONE.4.1 Snap a receipt | offline, queued | orange | `/app/projects/expense-claims/new` | Aisha |
| done | `20:6352` | PHONE.5.1 Log time | default | green | `/app/projects/time/new` | Aisha |

## accounts (56)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `12:6507` | P2P.4.1 Supplier invoices to process | default | orange | `/app/finance/supplier-invoices` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:6799` | P2P.4.2 Match a supplier invoice | default | orange | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:7113` | P2P.4.3 Invoice booked | default | orange | `/app/finance/supplier-invoices/:id` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:7323` | P2P.4.2 Match a supplier invoice | empty | orange | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:7558` | P2P.4.2 Match a supplier invoice | loading | orange | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:7789` | P2P.4.2 Match a supplier invoice | partially filled | orange | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| shell | `12:8103` | P2P.4.2 Match a supplier invoice | validation error | red | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| shell | `12:8359` | P2P.4.2 Match a supplier invoice | blocked by rule | red | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| shell | `12:8680` | P2P.4.2 Match a supplier invoice | waiting on someone | red | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:8997` | P2P.4.2 Match a supplier invoice | success | orange | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| done | `12:9316` | P2P.4.2 Match a supplier invoice | offline, queued | orange | `/app/finance/supplier-invoices/:id/match` | Emily (Accounts), Claire (Finance Manager) |
| shell | `13:6693` | P2P.5.1 Pick invoices to pay | default | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:7063` | P2P.5.2 Approve a payment run | default | red | `/app/finance/pay-suppliers/:runId/approve` | Emily prepares, Claire approves |
| shell | `13:7256` | P2P.5.3 Payments released | default | red | `/app/finance/pay-suppliers/:runId` | Emily prepares, Claire approves |
| shell | `13:7448` | P2P.5.1 Pick invoices to pay | empty | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:7693` | P2P.5.1 Pick invoices to pay | loading | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:7917` | P2P.5.1 Pick invoices to pay | partially filled | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:8282` | P2P.5.1 Pick invoices to pay | validation error | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:8561` | P2P.5.1 Pick invoices to pay | blocked by rule | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:8933` | P2P.5.1 Pick invoices to pay | waiting on someone | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:9301` | P2P.5.1 Pick invoices to pay | success | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| shell | `13:9671` | P2P.5.1 Pick invoices to pay | offline, queued | red | `/app/finance/pay-suppliers` | Emily prepares, Claire approves |
| done | `15:5496` | O2C.4.1 Collect what is owed | default | orange | `/app/finance/collect` | Emily (Accounts) |
| done | `15:5754` | O2C.4.1 Collect what is owed | empty | orange | `/app/finance/collect` | Emily (Accounts) |
| shell | `15:5943` | O2C.4.1 Collect what is owed | validation error | red | `/app/finance/collect` | Emily (Accounts) |
| shell | `15:6208` | O2C.4.1 Collect what is owed | blocked by rule | red | `/app/finance/collect` | Emily (Accounts) |
| shell | `15:6477` | O2C.4.1 Collect what is owed | success | red | `/app/finance/collect` | Emily (Accounts) |
| done | `17:5` | R2R.1.1 Match bank lines | default | orange | `/app/finance/bank-matching` | Emily |
| done | `17:315` | R2R.1.1 Match bank lines | empty | orange | `/app/finance/bank-matching` | Emily |
| done | `17:513` | R2R.1.1 Match bank lines | loading | orange | `/app/finance/bank-matching` | Emily |
| done | `17:713` | R2R.1.1 Match bank lines | partially filled | orange | `/app/finance/bank-matching` | Emily |
| shell | `17:989` | R2R.1.1 Match bank lines | validation error | red | `/app/finance/bank-matching` | Emily |
| done | `17:1204` | R2R.1.1 Match bank lines | blocked by rule | orange | `/app/finance/bank-matching` | Emily |
| shell | `17:1489` | R2R.1.1 Match bank lines | waiting on someone | red | `/app/finance/bank-matching` | Emily |
| done | `17:1772` | R2R.1.1 Match bank lines | success | orange | `/app/finance/bank-matching` | Emily |
| done | `17:2054` | R2R.1.1 Match bank lines | offline, queued | orange | `/app/finance/bank-matching` | Emily |
| done | `17:2344` | R2R.2.1 Post a journal | default | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| done | `17:2591` | R2R.2.1 Post a journal | empty | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| done | `17:2788` | R2R.2.1 Post a journal | loading | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| done | `17:2984` | R2R.2.1 Post a journal | partially filled | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| done | `17:3229` | R2R.2.1 Post a journal | validation error | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| shell | `17:3451` | R2R.2.1 Post a journal | blocked by rule | red | `/app/finance/journals/new` | Emily prepares, Claire approves |
| shell | `17:3703` | R2R.2.1 Post a journal | waiting on someone | red | `/app/finance/journals/new` | Emily prepares, Claire approves |
| done | `17:3951` | R2R.2.1 Post a journal | success | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| done | `17:4201` | R2R.2.1 Post a journal | offline, queued | orange | `/app/finance/journals/new` | Emily prepares, Claire approves |
| shell | `17:4458` | R2R.3.1 Close the month | default | red | `/app/finance/close` | Claire |
| shell | `17:4742` | R2R.3.1 Close the month | empty | red | `/app/finance/close` | Claire |
| shell | `17:4947` | R2R.3.1 Close the month | loading | red | `/app/finance/close` | Claire |
| shell | `17:5142` | R2R.3.1 Close the month | partially filled | red | `/app/finance/close` | Claire |
| shell | `17:5426` | R2R.3.1 Close the month | validation error | red | `/app/finance/close` | Claire |
| shell | `17:5648` | R2R.3.1 Close the month | blocked by rule | red | `/app/finance/close` | Claire |
| shell | `17:5943` | R2R.3.1 Close the month | waiting on someone | red | `/app/finance/close` | Claire |
| shell | `17:6234` | R2R.3.1 Close the month | success | red | `/app/finance/close` | Claire |
| shell | `17:6527` | R2R.3.1 Close the month | offline, queued | red | `/app/finance/close` | Claire |
| shell | `17:6823` | R2R.4.1 Trace a variance | default | red | `/app/finance/variance` | Claire |
| shell | `17:7065` | R2R.5.1 Revalue foreign currency balances | default | red | `/app/finance/revalue` |  |

## stock-operations (13)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `14:3397` | O2C.2.1 Pick an order | default | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:3695` | O2C.2.2 Dispatch to the customer | default | green | `/app/stock/dispatch/:id` | Jordan (Warehouse) |
| done | `14:3938` | O2C.2.1 Pick an order | empty | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:4173` | O2C.2.1 Pick an order | loading | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:4400` | O2C.2.1 Pick an order | partially filled | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:4679` | O2C.2.1 Pick an order | validation error | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:4933` | O2C.2.1 Pick an order | blocked by rule | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| shell | `14:5219` | O2C.2.1 Pick an order | waiting on someone | red | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:5501` | O2C.2.1 Pick an order | success | green | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `14:5785` | O2C.2.1 Pick an order | offline, queued | orange | `/app/stock/pick/:id` | Jordan (Warehouse) |
| done | `26:2743` | QA.1.1 Inspect incoming goods | default | green | `/app/stock/quality/inspect` |  |
| shell | `26:2988` | QA.1.2 Raise a non-conformance | default | red | `/app/stock/quality/non-conformance/new` |  |
| done | `20:7552` | PHONE.8.1 Pick on the phone | default | green | `/app/stock/pick/:id` | Jordan |

## inbox (17)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `20:5` | INBOX.1 Act on what waits for me | default | orange | `/app/home/approvals` | Raj |
| done | `20:333` | INBOX.1 Act on what waits for me | empty | orange | `/app/home/approvals` | Raj |
| done | `20:521` | INBOX.1 Act on what waits for me | loading | orange | `/app/home/approvals` | Raj |
| done | `20:704` | INBOX.1 Act on what waits for me | partially filled | orange | `/app/home/approvals` | Raj |
| done | `20:982` | INBOX.1 Act on what waits for me | validation error | orange | `/app/home/approvals` | Raj |
| done | `20:1269` | INBOX.1 Act on what waits for me | blocked by rule | red | `/app/home/approvals` | Raj |
| done | `20:1554` | INBOX.1 Act on what waits for me | waiting on someone | red | `/app/home/approvals` | Raj |
| done | `20:1837` | INBOX.1 Act on what waits for me | success | red | `/app/home/approvals` | Raj |
| done | `20:2122` | INBOX.1 Act on what waits for me | offline, queued | orange | `/app/home/approvals` | Raj |
| shell | `20:2414` | INBOX.2 Hand over my approvals while away | default | red | `/app/home/delegation` | Raj |
| shell | `20:2616` | INBOX.2 Hand over my approvals while away | validation error | red | `/app/home/delegation` | Raj |
| shell | `20:2794` | INBOX.2 Hand over my approvals while away | blocked by rule | red | `/app/home/delegation` | Raj |
| shell | `20:3004` | INBOX.2 Hand over my approvals while away | success | red | `/app/home/delegation` | Raj |
| done | `20:3216` | INBOX.3.1 Approvals on the phone | default | orange | `/app/home/approvals` | Raj on the go |
| shell | `20:3323` | INBOX.3.2 Approve on the phone | default | red | `/app/home/approvals/:id` | Raj on the go |
| shell | `20:3425` | INBOX.3.3 Approved on the phone | default | red | `/app/home/approvals/:id` | Raj on the go |
| shell | `20:3506` | INBOX.3.2 Approve on the phone | offline, queued | red | `/app/home/approvals/:id` | Raj on the go |

## reports (3)

| Status | Node | Screen | State | Ready | Route | Persona |
| --- | --- | --- | --- | --- | --- | --- |
| done | `30:5` | REP.1.1 Find a report by question | default | orange | `/app/reports` |  |
| done | `30:265` | REP.1.2 Run a report | default | orange | `/app/reports/:slug` |  |
| shell | `30:475` | REP.1.3 Ask a question in words | default | red | `/app/reports/ask` |  |

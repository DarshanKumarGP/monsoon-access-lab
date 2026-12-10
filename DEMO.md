# Reviewer walkthrough

## Response capacity

1. Start a fresh [Relief exercise](https://darshankumargp.github.io/monsoon-access-lab/#/relief). Choose **Response capacity** and change **Available teams** to **1 team**. The two clinics serve 270 of 527 estimated requests. One team adds 100.
2. Select **2 teams**. Each has 100 slots, but the shared stock contains 150 kits. Outreach can add at most 150 requests. The recommended plan reaches that limit, serving 420 in total and leaving 107 unmet.
3. Inspect the other scenario. The same 107 unmet requests now include 49 outside the travel target and 58 lacking capacity. Check the site usage and community rows. Increasing stock to 175 raises the served total to 445.
4. Set kits to zero. Only the clinics remain. Prepare and review the brief. Simulation stays disabled because there is no outreach assignment. Save the scenario and reopen it to verify a fresh review is required.

## Street routing demonstration

Open **Travel → Explore mapped street routes**. For the default Marathahalli closure, switch between Drive (4.9 to 9.8 minutes), Walk (20.2 minutes both ways through the comparison), and Cycle (10.8 to 16.6 minutes). Each uses its own eligible street graph.

Select **Hoodi**, keep the clinic as origin and choose **Walk to a metro entrance**. The normal result reaches Garudacharpalya entrance A in about 4.1 minutes. Switch to bus access for an 11-minute walk to Bhoruka Steel. Choose **Whitefield Road near the clinic** to see a disconnected approach. The result is bounded by the extract. A different route may exist outside it.

## Optional shared-team demonstration (v0.9)

On the [public Team page](https://darshankumargp.github.io/monsoon-access-lab/#/coordinate), choose **Submit example report**, **Review example report**, then **Apply example reopening**. The preview adds 6,300 modeled residents within 15 minutes of care. Applying it takes walkthrough coverage from 35,900 to 42,200. **Restart walkthrough** resets the example.

First follow the [team setup guide](COORDINATION.md). Use three separate browser profiles or private sessions with reporter, reviewer and coordinator accounts. This workflow runs on the optional team server, not GitHub Pages.

1. Reporter: open **Team → Submit observation**, select **Marathahalli Underpass**, choose **Available again**, keep the current observation time, and enter a clearly labeled exercise note. Submit it. The shared scenario remains at **35,900** residents within care reach.
2. Reviewer: **Refresh team**, record a decision note and **Review report**. The preview shows **+6,300** residents; the reviewer cannot apply it. A report's author cannot review their own report.
3. Coordinator: **Refresh team** and **Apply to team scenario**. Revision advances to **2**, covering **42,200** residents. Choose **Load team scenario** to update local planning pages and return the brief to draft. Refreshing alone does not change the local exercise.
4. Open **History** to see the different authors of the submission, review and application. In **All** reports, inspect the applied record. Show a competing edit from another coordinator: the older action is rejected until its view is refreshed.

The public **Team** page explains the same workflow and links the runnable setup. It does not present a simulated login as real multi-user storage.

## Core four-minute walkthrough

Allow about four minutes. Start in a fresh tab with the default **Monsoon disruption** scenario, a 15-minute care target, and zero modeled transit uptake. [Open Monsoon Access Lab](https://darshankumargp.github.io/monsoon-access-lab/)

| Step | Action | Expected result |
| --- | --- | --- |
| 1. See the impact | In **Overview**, read the care access cards and open **Expand map**. Switch to **Population**, then press **Esc**. | **35,900** modeled residents are within the care target. **6,300** move outside it compared with normal conditions. The chosen layer stays selected and focus returns to **Expand map**. |
| 2. Compare a trip | Open **Travel** with the default Marathahalli to ITPL trip. Check the normal and disrupted comparison, then inspect the Metro breakdown. | Road time rises from **20.3** to **31.9 minutes**. The normal road route uses Marathahalli Underpass. The **32-minute** Metro option includes 24 minutes walking, 3 waiting and 5 riding. |
| 3. Allocate one team | Open **Relief** and set **Available teams** to **1 team**. | The recommended outreach site is **Bellandur**. In the active scenario, **7,600** more modeled residents in Bellandur and Haralur are within the care target. |
| 4. Review and save | Open **Brief**. Preview **Exercise alert** and **Dispatch brief**, then select **Mark reviewed** and **Simulate dispatch**. Select **Save scenario file** if you want to replay it. | The brief names the same communities and displays the simulated dispatch time in IST. Loading the saved JSON restores the inputs and starts a fresh review. |
| 5. Test recovery | Return to **Overview**, select **Test what-if changes**, then apply **Reopen Marathahalli Underpass**. Open **Brief** again. | Care coverage rises to **42,200** modeled residents. The edited scenario starts with the alert and brief back in draft. |

## Try the v0.8 expansion

Allow another two minutes, starting with the default scenario in a fresh tab.

1. Open **Monitor**. Select **Try demo reports**. On the Marathahalli Underpass report, enter an exercise review note and choose **Mark locally reviewed**. The preview shows **+6,300** modeled residents within reach of care. Apply it, then check that Overview shows **42,200** within the target and Brief requires a fresh review.
2. Export the reports if useful. Reimported reports require review. Reports persist on the device, but the exercise resets on reload unless its saved scenario is loaded from Brief.
3. Open **Explore**, choose **Marathahalli**, select **Load detailed map · online**, then **3D**. Inspect the mapped buildings, try **2D**, and use **Fit whole pilot area**. Use **Compare travel from here** to carry a selected community into Travel.
4. Optionally load the current forecast in **Monitor**. Values depend on the retrieval time and are forecast context. Missing connectivity leaves the planning exercise usable.

## Run without a connection

Download the standalone HTML and open it in your browser. The exercise, datasets, interface, and map worker are bundled in the file. Current weather, detailed online tiles, and the Google reference need an internet connection. To replay saved inputs, open **Brief** and choose **Load scenario file**. [Offline release](https://github.com/DarshanKumarGP/monsoon-access-lab/releases/latest)

## How to interpret the results

The default exercise uses modeled roads, demand, care sites, and population. The map also offers dated reference layers, a mapped street-routing pilot, and an unofficial timetable sample on separate parts of the app. Use the exercises to compare plausible scenarios with a coordinator. Confirm current conditions with responsible agencies before operational use. [Data sources and assumptions](SOURCES.md) · [Codex Evidence Pack](EVIDENCE.md)

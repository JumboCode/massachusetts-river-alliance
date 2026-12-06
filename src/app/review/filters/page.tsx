/***************************************************************
 *
 *                src/app/review/filters/page.tsx
 *
 *         Author: Zander, Will, Caitlyn
 *           Date: 10/22/2026
 *
 *        Summary: Loads the sites for the review filters page
 *
 **************************************************************/

import { getSites } from "@/lib/arcgis";
import { ReviewFilters } from "./_components/review-filters";

export default async function ReviewFiltersPage() {
    const sites = await getSites();
    return <ReviewFilters sites={sites} />;
}

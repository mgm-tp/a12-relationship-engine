/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

import type { FC } from "react";
import { useSelector } from "react-redux";

import { css, styled } from "styled-components";

import { ChangelogSelectors } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { Status, type StatusVariant } from "@com.mgmtp.a12.widgets/widgets-core";

interface BadgeEntry {
	readonly key: string;
	readonly variant: StatusVariant;
	readonly label: string;
}

/**
 * Renders one widgets-core {@link Status} badge per link target in the given relationship's
 * lifecycle, classified as `success` (added), `error` (removed), or `warning` (withdrawn: added
 * then removed again within the same activity).
 *
 * Reads `ChangelogSelectors.lifecycleStatesByDoc(activityId, undefined, relationshipName, targetRole)` --
 * scoped to one relationship/target-role pair, unlike the activity-wide
 * `ChangelogSelectors.effectiveChanges(activityId)`. This matches the panel's placement directly
 * under the `TableList`/`DualPane` binding it summarizes (see `CustomizationFormEngine.tsx`).
 *
 * @experimental `ChangelogSelectors` is `@experimental` on the public `.` entry; its shape may
 * still change before stabilization.
 */
export const ChangelogBadgePanel: FC<{
	readonly activityId: string;
	readonly relationshipName: string;
	readonly targetRole: string;
}> = ({ activityId, relationshipName, targetRole }) => {
	const lifecycle = useSelector(
		ChangelogSelectors.lifecycleStatesByDoc(activityId, undefined, relationshipName, targetRole)
	);
	const entries = toBadgeEntries(lifecycle);

	if (entries.length === 0) {
		return null;
	}

	return (
		<StyledPanel>
			{entries.map((entry) => (
				<Status key={entry.key} variant={entry.variant}>
					{entry.label}
				</Status>
			))}
		</StyledPanel>
	);
};

const StyledPanel = styled.div.withConfig({ displayName: "StyledChangelogBadgePanel-sc-" })(({ theme }) => {
	const { spacingXs } = theme.spacing.spacing;

	return css`
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: ${spacingXs}px;
	`;
});

function toBadgeEntries(lifecycle: ChangelogSelectors.LifecycleSets): readonly BadgeEntry[] {
	const added = lifecycle.added.map((docRef) => toBadgeEntry(docRef, "success", "Added"));
	const removed = lifecycle.removed.map((docRef) => toBadgeEntry(docRef, "error", "Removed"));
	const withdrawn = lifecycle.withdrawn.map((docRef) => toBadgeEntry(docRef, "warning", "Withdrawn"));

	return [...added, ...removed, ...withdrawn];
}

function toBadgeEntry(docRef: string, variant: StatusVariant, label: string): BadgeEntry {
	return { key: `${variant}-${docRef}`, variant, label: `${label}: ${docRef}` };
}

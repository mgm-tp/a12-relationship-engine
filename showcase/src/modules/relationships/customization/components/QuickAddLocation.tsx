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
import { useDispatch } from "react-redux";

import type { Changelog } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { RelationshipEngineActions } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";
import { Button } from "@com.mgmtp.a12.widgets/widgets-core";

/** Dispatches `docAdded` + `linkAdded` directly, bypassing `linkLifecycleSaga` (no reload / single-selection enforcement). */
export const QuickAddLocationButton: FC<{
	readonly activityId: string;
	readonly sourceDocRef: string;
	readonly sourceRole: string;
}> = ({ activityId, sourceDocRef, sourceRole }) => {
	const dispatch = useDispatch();

	const handleClick = (): void => {
		const draftingDocRef = nextShowcaseDraftingDocRef(TARGET_MODEL);
		const docAdded: Changelog.DocAdded = {
			kind: "docAdded",
			docRef: draftingDocRef,
			document: {
				address: {
					street: "Quang Trung",
					number: "72",
					country: "Vietnam",
					city: "Đà Nẵng",
					hasAdditionalAttributes: true
				}
			},
			documentModelName: TARGET_MODEL
		};

		const linkId = nextShowcaseDraftingLinkId(RELATIONSHIP);
		const linkAdded: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId,
			linkRef: {
				id: linkId,
				linkDescriptor: {
					relationshipModel: RELATIONSHIP,
					entities: [
						{ role: sourceRole, docRef: sourceDocRef },
						{ role: TARGET_ROLE, docRef: draftingDocRef }
					]
				}
			}
		};
		dispatch(RelationshipEngineActions.Commands.addChangeLogs({ activityId, changes: [docAdded, linkAdded] }));
	};

	return <Button label="📍 Add current location" onClick={handleClick} primary />;
};

const RELATIONSHIP = "Location";
const TARGET_ROLE = "address";
const TARGET_MODEL = "Address-document";

/**
 * Showcase-only drafting-ID generators, mirroring the `<model>_NEW_<n>` / `__NEW__/<model>/<n>`
 * shape produced by the internal `nextDraftingDocRef`/`nextDraftingLinkId` helpers, but without
 * depending on the `@internal` `changelog(activityId)` selector those helpers require as input.
 * A random suffix is genuinely unlikely to collide with another drafting entry created within the
 * same demo session; this is not a production-grade collision guarantee.
 */
function nextShowcaseDraftingDocRef(baseName: string): string {
	return `${baseName}_NEW_${crypto.randomUUID().slice(0, 8)}`;
}

/** @see nextShowcaseDraftingDocRef */
function nextShowcaseDraftingLinkId(relationshipModel: string): string {
	return `__NEW__/${relationshipModel}/${crypto.randomUUID().slice(0, 8)}`;
}

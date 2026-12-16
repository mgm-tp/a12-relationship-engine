// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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

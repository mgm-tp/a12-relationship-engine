// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Changelog } from "../../state.js";

interface LinkDeletedChangeQuery {
	readonly linkId: string;
	readonly linkRef: Changelog.LinkDeleted["linkRef"];
	readonly linkDocument: Changelog.LinkDeleted["linkDocument"];
	readonly linkDocRef: Changelog.LinkDeleted["linkDocRef"];
}

// Omits linkDocRef entirely rather than setting it to undefined, since this entry is later deep-compared and serialized.
export function buildLinkDeletedChange({
	linkId,
	linkRef,
	linkDocument,
	linkDocRef
}: LinkDeletedChangeQuery): Changelog.LinkDeleted {
	return {
		kind: "linkDeleted",
		linkId,
		linkRef,
		linkDocument,
		...(linkDocRef !== undefined ? { linkDocRef } : {})
	};
}

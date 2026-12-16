// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Changelog } from "../../../../store/index.js";

/** @internal */
export type LinkChange = Changelog.LinkAdded | Changelog.LinkDeleted | Changelog.LinkDocChanged;

/** @internal */
export function isLinkChange(change: Changelog.Change): change is LinkChange {
	return (
		Changelog.LinkAdded.isInstance(change) ||
		Changelog.LinkDeleted.isInstance(change) ||
		Changelog.LinkDocChanged.isInstance(change)
	);
}

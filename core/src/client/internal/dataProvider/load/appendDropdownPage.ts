// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipEngineDataHolder } from "../../../../store/index.js";

type DocumentItem = RelationshipEngineDataHolder.DropdownSelectionDataHolder.DocumentItem;
type LinkData = RelationshipEngineDataHolder.DropdownSelectionDataHolder.DropdownLinkData;

/** The documents and links a dropdown holds, either for one loaded page or for all pages so far. */
interface DropdownPage {
	readonly availableItems: DocumentItem[];
	readonly links: ReadonlyArray<LinkData>;
}

/** Appends a loaded page to the pages before it, skipping known entries. `undefined` starts a new list. */
export function appendDropdownPage(loaded: DropdownPage | undefined, page: DropdownPage): DropdownPage {
	return {
		availableItems: appendUnseen(loaded?.availableItems, page.availableItems, function docRefOf(item) {
			return item.docRef;
		}),
		links: appendUnseen(loaded?.links, page.links, function linkIdOf(link) {
			return link.linkRef.id;
		})
	};
}

/** Concatenates both arrays, dropping the entries of `page` whose key already occurs in `loaded`. */
function appendUnseen<T>(
	loaded: ReadonlyArray<T> | undefined,
	page: ReadonlyArray<T>,
	keyOf: (entry: T) => string
): T[] {
	const loadedKeys = new Set(loaded?.map(keyOf) ?? []);

	const unseen = page.filter(function isUnseen(entry) {
		return !loadedKeys.has(keyOf(entry));
	});

	return [...(loaded ?? []), ...unseen];
}

// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { renderHook } from "@testing-library/react";
import { test, expect, describe } from "vitest";

import type { JSONDocument, OverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { RelationshipEngineEvents } from "../../../../models/index.js";
import type { ChangelogSelectors } from "../../../../store/index.js";

import { useAvailableItemsRowActionStyling } from "./useAvailableItemsRowActionStyling.js";

function lifecycleOf(sets: Partial<ChangelogSelectors.LifecycleSets>): ChangelogSelectors.LifecycleSets {
	return { added: [], removed: [], withdrawn: [], inherited: [], ...sets };
}

function stylingFor(
	id: string,
	lifecycle: ChangelogSelectors.LifecycleSets,
	alreadyLinked: ReadonlySet<string>,
	duplicatesAllowed: boolean,
	event: string = RelationshipEngineEvents.ADD_LINK
) {
	const { result } = renderHook(() => useAvailableItemsRowActionStyling(lifecycle, alreadyLinked, duplicatesAllowed));

	return result.current({ row: { id } as JSONDocument, button: { event } as OverviewModel.Button });
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.useAvailableItemsRowActionStyling", () => {
	test("duplicates allowed: ADD_LINK stays enabled for added and already-linked rows", () => {
		const lifecycle = lifecycleOf({ added: ["doc-added"] });
		const alreadyLinked = new Set(["doc-linked"]);

		expect(stylingFor("doc-added", lifecycle, alreadyLinked, true)).toBeUndefined();
		expect(stylingFor("doc-linked", lifecycle, alreadyLinked, true)).toBeUndefined();
	});

	test("duplicates not allowed: ADD_LINK is disabled for a row added in this session", () => {
		expect(stylingFor("doc-added", lifecycleOf({ added: ["doc-added"] }), new Set(), false)).toStrictEqual({
			disabled: true
		});
	});

	test("duplicates not allowed: ADD_LINK is disabled for an already-linked row", () => {
		expect(stylingFor("doc-linked", lifecycleOf({}), new Set(["doc-linked"]), false)).toStrictEqual({
			disabled: true
		});
	});

	test("duplicates not allowed: ADD_LINK is enabled for a linked row that was removed or withdrawn", () => {
		const alreadyLinked = new Set(["doc-removed", "doc-withdrawn"]);
		const lifecycle = lifecycleOf({ removed: ["doc-removed"], withdrawn: ["doc-withdrawn"] });

		expect(stylingFor("doc-removed", lifecycle, alreadyLinked, false)).toBeUndefined();
		expect(stylingFor("doc-withdrawn", lifecycle, alreadyLinked, false)).toBeUndefined();
	});

	test("duplicates not allowed: buttons other than ADD_LINK are left alone", () => {
		expect(
			stylingFor("doc-added", lifecycleOf({ added: ["doc-added"] }), new Set(["doc-added"]), false, "OTHER_EVENT")
		).toBeUndefined();
	});
});

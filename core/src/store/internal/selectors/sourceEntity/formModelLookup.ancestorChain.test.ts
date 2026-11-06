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

import { test, expect, describe } from "vitest";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import type { FormModelIndex } from "../../utils/formModelLookup.js";

import { findAncestorDetachedRepeatChain } from "./formModelLookup.js";

function detachedRepeat(id: string, groupRef: string): FormModel.DetachedRepeat {
	return { id, type: "DetachedRepeat", groupRef } as FormModel.DetachedRepeat;
}

function nonRepeatElement(id: string): FormModel.ScreenElement {
	return { id, type: "CustomScreenElement" } as FormModel.ScreenElement;
}

function fmIndexOf(overrides: Partial<FormModelIndex> = {}): FormModelIndex {
	return { byId: {}, ancestorDetachedRepeatById: {}, elementIdByUiModelId: {}, pathById: {}, ...overrides };
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.sourceEntity.formModelLookup.findAncestorDetachedRepeatChain", () => {
	test("returns an empty chain when uiModelId is undefined", () => {
		expect(findAncestorDetachedRepeatChain(undefined, fmIndexOf())).toEqual([]);
	});

	test("returns an empty chain when the element has no ancestor repeat (0-level)", () => {
		const element = nonRepeatElement("elementChild");
		const index = fmIndexOf({
			byId: { elementChild: element },
			elementIdByUiModelId: { uiModelA: "elementChild" }
		});

		expect(findAncestorDetachedRepeatChain("uiModelA", index)).toEqual([]);
	});

	test("returns a single-entry chain for one level of nesting", () => {
		const repeat = detachedRepeat("repeat1", "group1");
		const element = nonRepeatElement("elementChild");
		const index = fmIndexOf({
			byId: { elementChild: element },
			ancestorDetachedRepeatById: { elementChild: repeat },
			elementIdByUiModelId: { uiModelB: "elementChild" }
		});

		expect(findAncestorDetachedRepeatChain("uiModelB", index)).toEqual([repeat]);
	});

	test("includes the element itself first when it is a DetachedRepeat", () => {
		const repeat = detachedRepeat("repeat1", "group1");
		const index = fmIndexOf({
			byId: { repeat1: repeat },
			elementIdByUiModelId: { uiModelC: "repeat1" }
		});

		expect(findAncestorDetachedRepeatChain("uiModelC", index)).toEqual([repeat]);
	});

	test("returns a two-level chain, nearest-first", () => {
		const outer = detachedRepeat("outer", "groupOuter");
		const inner = detachedRepeat("inner", "groupInner");
		const element = nonRepeatElement("elementChild");
		const index = fmIndexOf({
			byId: { elementChild: element, inner, outer },
			ancestorDetachedRepeatById: { elementChild: inner, inner: outer },
			elementIdByUiModelId: { uiModelD: "elementChild" }
		});

		expect(findAncestorDetachedRepeatChain("uiModelD", index)).toEqual([inner, outer]);
	});

	test("returns a three-level chain, nearest-first, when the element is itself the innermost repeat", () => {
		const outer = detachedRepeat("outer", "groupOuter");
		const middle = detachedRepeat("middle", "groupMiddle");
		const inner = detachedRepeat("inner", "groupInner");
		const index = fmIndexOf({
			byId: { inner, middle, outer },
			ancestorDetachedRepeatById: { inner: middle, middle: outer },
			elementIdByUiModelId: { uiModelE: "inner" }
		});

		expect(findAncestorDetachedRepeatChain("uiModelE", index)).toEqual([inner, middle, outer]);
	});

	test("stops safely and does not loop forever when ancestorDetachedRepeatById forms a cycle", () => {
		const repeatA = detachedRepeat("repeatA", "groupA");
		const repeatB = detachedRepeat("repeatB", "groupB");
		const index = fmIndexOf({
			byId: { repeatA, repeatB },
			ancestorDetachedRepeatById: { repeatA: repeatB, repeatB: repeatA },
			elementIdByUiModelId: { uiModelF: "repeatA" }
		});

		const chain = findAncestorDetachedRepeatChain("uiModelF", index);

		expect(chain).toEqual([repeatA, repeatB]);
	});
});

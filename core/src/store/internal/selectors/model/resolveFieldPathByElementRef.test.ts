// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { documentServiceFactory, resolveFieldPathByElementRef } from "./resolveFieldPathByElementRef.js";

const DOCUMENT_MODEL = {} as DocumentModel;

// Spies rather than vi.mock: a hoisted module mock does not apply when another test file has
// already loaded the module into the shared registry (vitest runs with isolate: false).
function mockGetPathById(result: ModelPath | undefined) {
	vi.spyOn(documentServiceFactory, "getDocumentModelSearchService").mockReturnValue({
		getPathById: () => result
	} as never);
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.resolveFieldPathByElementRef", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("returns undefined when the search service finds no path for the elementRef", () => {
		mockGetPathById(undefined);

		const result = resolveFieldPathByElementRef(DOCUMENT_MODEL, "unknown-element");

		expect(result).toBeUndefined();
	});

	test("converts the resolved ModelPath into its string form", () => {
		mockGetPathById([{ elementName: "GroupA" }, { elementName: "Field1" }]);

		const result = resolveFieldPathByElementRef(DOCUMENT_MODEL, "field-1");

		expect(result).toBe("/GroupA/Field1");
	});
});

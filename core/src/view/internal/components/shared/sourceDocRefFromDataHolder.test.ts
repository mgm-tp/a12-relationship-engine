// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";

import { sourceDocRefFromDataHolder } from "./sourceDocRefFromDataHolder.js";

function buildDataHolder(slices: Record<string, {} | undefined>): Activity.DataHolder {
	return {
		descriptor: { type: "selected", feature: "relationship" },
		slices,
		dirty: false,
		loadingState: "loaded",
		savingState: "not_saved"
	};
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.sourceDocRefFromDataHolder", () => {
	test("returns undefined when dataHolder is undefined", () => {
		expect(sourceDocRefFromDataHolder(undefined)).toBeUndefined();
	});

	test("returns undefined when slices are missing id/uiConfiguration", () => {
		const dataHolder = buildDataHolder({ sourceEntity: { docRef: "doc-1", role: "source" } });

		expect(sourceDocRefFromDataHolder(dataHolder)).toBeUndefined();
	});

	test("returns undefined when the resolved docRef is null", () => {
		const dataHolder = buildDataHolder({
			id: "holder-1",
			uiConfiguration: {},
			sourceEntity: { docRef: null, role: "source" }
		});

		expect(sourceDocRefFromDataHolder(dataHolder)).toBeUndefined();
	});

	test("returns the docRef for conforming slices", () => {
		const dataHolder = buildDataHolder({
			id: "holder-1",
			uiConfiguration: {},
			sourceEntity: { docRef: "doc-1", role: "source" }
		});

		expect(sourceDocRefFromDataHolder(dataHolder)).toBe("doc-1");
	});
});

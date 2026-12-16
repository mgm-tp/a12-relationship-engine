// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { fromCdd } from "../../../internal/cdm/cdd/core/adapter/fromCdd.js";
import { deserializeDocumentModel } from "../../../internal/cdm/commons/modelUtils.js";
import contractCDM from "../testData/ContractCDM.json" with { type: "json" };

import Contract24Cdd from "./Contract24Cdd.json" with { type: "json" };

describe("com.mgmtp.a12.relationshipengine-core.extensions.cdm.cdd", () => {
	describe("fromCdd", () => {
		test("returns the docRefs and linkDescriptors of all documents and links in the cdd", () => {
			const cdm = deserializeDocumentModel(contractCDM);

			const cddReferences = fromCdd({
				cdm,
				pendingUsages: [],
				rootDocRef: "Contract-document/24",
				cachedCdd: {
					cdd: Contract24Cdd,
					snapshotChangeCounter: 0
				}
			});

			expect(cddReferences).not.toBe(undefined);

			expect(cddReferences.docRefs).toEqual(
				expect.arrayContaining([
					"Contract-document/24",
					"BusinessPartner-document/21",
					"Address-document/13",
					"Address-document/14",
					"BusinessPartner-document/22",
					"Address-document/19",
					"BusinessPartner-document/23",
					"Address-document/20"
				])
			);

			expect(cddReferences.linkIds).toEqual(
				expect.arrayContaining(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"])
			);
		});
	});
});

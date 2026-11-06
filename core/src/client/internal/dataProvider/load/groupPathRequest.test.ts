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

import { test, expect, describe, vi } from "vitest";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";

import type { RequestSelectorMapNG as RERequestSelectorMap } from "../../requestSelectorMap.js";

import {
	buildGroupPathQueryConfig,
	buildGroupPathQuerySelector,
	buildDocumentQueryConfig,
	type GroupPathRequestSpec
} from "./groupPathRequest.js";

describe("buildGroupPathQueryConfig", () => {
	test("omits fields entirely when groupPath is absent", () => {
		const spec: GroupPathRequestSpec = {
			activityId: "activity-1",
			id: "subtree-parent",
			targetDocumentModel: "ParentModel",
			docRef: "parent-doc",
			isCdm: true
		};

		const config = buildGroupPathQueryConfig(spec);

		expect(config.fields).toBeUndefined();
		expect(JSON.stringify(config)).not.toContain('"fields"');
	});

	test("passes a single-field projection when groupPath is present", () => {
		const groupPath = ModelPath.fromString("/childCategories");
		const spec: GroupPathRequestSpec = {
			activityId: "activity-1",
			id: "subtree-parent",
			targetDocumentModel: "ParentModel",
			docRef: "parent-doc",
			groupPath,
			isCdm: true
		};

		const config = buildGroupPathQueryConfig(spec);

		expect(config.fields).toEqual([ModelPath.toString(groupPath)]);
	});

	test("reloadAndPropagate's CDM id + groupPath spec produces the pre-change request field by field", () => {
		const groupPath = ModelPath.fromString("/childCategories");
		const spec: GroupPathRequestSpec = {
			activityId: "activity-1",
			id: "subtree-CategoryCategory",
			targetDocumentModel: "ContractCDM",
			docRef: "parent-doc",
			groupPath,
			isCdm: true
		};

		expect(buildGroupPathQueryConfig(spec)).toEqual({
			activityId: "activity-1",
			id: "subtree-CategoryCategory",
			targetDocumentModel: "ContractCDM",
			paging: { pageNumber: 0, pageSize: 1 },
			constraint: { operator: "exact_match", field: "/__meta/docRef", value: "parent-doc" },
			fields: [ModelPath.toString(groupPath)]
		});
	});
});

describe("buildDocumentQueryConfig", () => {
	test("carries the target document model and docRef constraint, without fields, links, or paging", () => {
		const spec: GroupPathRequestSpec = {
			activityId: "activity-1",
			id: "subtree-parent",
			targetDocumentModel: "Category-document",
			docRef: "parent-doc",
			isCdm: false
		};

		const config = buildDocumentQueryConfig(spec);

		expect(config).toEqual({
			activityId: "activity-1",
			id: "subtree-parent",
			targetDocumentModel: "Category-document",
			constraint: { operator: "exact_match", field: "/__meta/docRef", value: "parent-doc" }
		});
		expect(config.fields).toBeUndefined();
		expect(config.links).toBeUndefined();
	});
});

describe("buildGroupPathQuerySelector", () => {
	function buildRequestSelectorMapStub(): RERequestSelectorMap {
		return {
			queryDocument: vi.fn(() => () => ({}) as never),
			queryDocumentGraph: vi.fn(() => () => ({}) as never)
		} as unknown as RERequestSelectorMap;
	}

	test("composed spec calls only queryDocumentGraph", () => {
		const requestSelectorMap = buildRequestSelectorMapStub();
		const spec: GroupPathRequestSpec = {
			activityId: "activity-1",
			id: "subtree-parent",
			targetDocumentModel: "ContractCDM",
			docRef: "parent-doc",
			isCdm: true
		};

		buildGroupPathQuerySelector(spec, requestSelectorMap);

		expect(requestSelectorMap.queryDocumentGraph).toHaveBeenCalledTimes(1);
		expect(requestSelectorMap.queryDocument).not.toHaveBeenCalled();
	});

	test("flat spec calls only queryDocument", () => {
		const requestSelectorMap = buildRequestSelectorMapStub();
		const spec: GroupPathRequestSpec = {
			activityId: "activity-1",
			id: "subtree-parent",
			targetDocumentModel: "Category-document",
			docRef: "parent-doc",
			isCdm: false
		};

		buildGroupPathQuerySelector(spec, requestSelectorMap);

		expect(requestSelectorMap.queryDocument).toHaveBeenCalledTimes(1);
		expect(requestSelectorMap.queryDocumentGraph).not.toHaveBeenCalled();
	});
});

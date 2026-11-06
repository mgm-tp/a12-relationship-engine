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

import { it, expect, describe } from "vitest";

import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { queryVariableKeys } from "./keys.js";

function queryWith(constraint?: Query.Operator, links?: Query.QueryLink[]): Query.QueryRoot {
	return { targetDocumentModel: "Category_DM", constraint, links } as Query.QueryRoot;
}

function exactMatch(value: string): Query.Operator {
	return { operator: "exact_match", path: "/Category/AcceptedType", value } as unknown as Query.Operator;
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.queryVariable.keys", () => {
	it("collects the key of an exact-match placeholder", () => {
		const keys = queryVariableKeys(queryWith(exactMatch("${Product_DM, [/Product/Type]}")));

		expect([...keys]).toEqual(["Product_DM/Product/Type"]);
	});

	it("builds no separator when the placeholder omits the leading slash, matching querymodel-core's own lookup", () => {
		const keys = queryVariableKeys(queryWith(exactMatch("${Product_DM, [Product/Type]}")));

		expect([...keys]).toEqual(["Product_DMProduct/Type"]);
	});

	// Guards the copy of querymodel-core's traversal: these are the operators `replaceVariables`
	// substitutes into, so a release that adds one must add it here too, or reloads quietly stop.
	it("collects a key from every operator that carries a placeholder", () => {
		const placeholder = "${Product_DM, [/Product/Type]}";
		const carriers: Query.Operator[] = [
			exactMatch(placeholder),
			{ operator: "and", operands: [exactMatch(placeholder)] },
			{ operator: "or", operands: [exactMatch(placeholder)] },
			{ operator: "not", operand: exactMatch(placeholder) },
			{ operator: "has", relationshipName: "r", constraint: exactMatch(placeholder) },
			{ operator: "double_range", path: "/p", from: placeholder },
			{ operator: "date_range", path: "/p", from: placeholder },
			{ operator: "datefragment_range", path: "/p", to: placeholder }
		] as unknown as Query.Operator[];

		for (const carrier of carriers) {
			expect([...queryVariableKeys(queryWith(carrier))]).toEqual(["Product_DM/Product/Type"]);
		}
	});

	it("collects no key from a literal value", () => {
		expect(queryVariableKeys(queryWith(exactMatch("Footwear"))).size).toBe(0);
	});

	it("collects no key from a query without a constraint", () => {
		expect(queryVariableKeys(queryWith()).size).toBe(0);
	});

	it("tolerates the whitespace the Query Editor may emit around the model name", () => {
		const keys = queryVariableKeys(queryWith(exactMatch("${Product_DM ,  [/Product/Type]}")));

		expect([...keys]).toEqual(["Product_DM/Product/Type"]);
	});

	it("descends into and/or operands", () => {
		const constraint = {
			operator: "and",
			operands: [
				exactMatch("${Product_DM, [/Product/Type]}"),
				{ operator: "or", operands: [exactMatch("${Product_DM, [/Product/Size]}")] }
			]
		} as Query.Operator;

		expect([...queryVariableKeys(queryWith(constraint))].sort()).toEqual([
			"Product_DM/Product/Size",
			"Product_DM/Product/Type"
		]);
	});

	it("descends into a not operand", () => {
		const constraint = { operator: "not", operand: exactMatch("${Product_DM, [/Product/Type]}") } as Query.Operator;

		expect([...queryVariableKeys(queryWith(constraint))]).toEqual(["Product_DM/Product/Type"]);
	});

	it("descends into both constraints of a has operator", () => {
		const constraint = {
			operator: "has",
			relationshipModel: "ProductCategory_RM",
			targetRole: "category",
			constraint: exactMatch("${Product_DM, [/Product/Type]}"),
			linkDocumentConstraint: exactMatch("${Product_DM, [/Product/Size]}")
		} as Query.Operator;

		expect([...queryVariableKeys(queryWith(constraint))].sort()).toEqual([
			"Product_DM/Product/Size",
			"Product_DM/Product/Type"
		]);
	});

	it("collects both bounds of a double range", () => {
		const constraint = {
			operator: "double_range",
			path: "/Category/Weight",
			from: "${Product_DM, [/Product/MinWeight]}",
			to: "${Product_DM, [/Product/MaxWeight]}"
		} as unknown as Query.Operator;

		expect([...queryVariableKeys(queryWith(constraint))].sort()).toEqual([
			"Product_DM/Product/MaxWeight",
			"Product_DM/Product/MinWeight"
		]);
	});

	it("collects both bounds of a date range", () => {
		const constraint = {
			operator: "date_range",
			path: "/Category/ValidFrom",
			from: "${Product_DM, [/Product/Released]}",
			to: "${Product_DM, [/Product/Retired]}"
		} as unknown as Query.Operator;

		expect([...queryVariableKeys(queryWith(constraint))].sort()).toEqual([
			"Product_DM/Product/Released",
			"Product_DM/Product/Retired"
		]);
	});

	it("descends into link constraints, link document constraints and nested links", () => {
		const links = [
			{
				relationship: "ProductCategory_RM",
				targetRole: "category",
				constraint: exactMatch("${Product_DM, [/Product/Type]}"),
				linkDocumentConstraint: exactMatch("${Product_DM, [/Product/Size]}"),
				links: [
					{
						relationship: "CategoryVendor_RM",
						targetRole: "vendor",
						constraint: exactMatch("${Product_DM, [/Product/Vendor]}")
					}
				]
			}
		] as unknown as Query.QueryLink[];

		expect([...queryVariableKeys(queryWith(undefined, links))].sort()).toEqual([
			"Product_DM/Product/Size",
			"Product_DM/Product/Type",
			"Product_DM/Product/Vendor"
		]);
	});
});

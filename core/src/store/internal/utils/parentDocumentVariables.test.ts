// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { it, expect, describe } from "vitest";

import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import { QueryBuilder, QueryIntrospection } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { QueryVariables } from "./parentDocumentVariables.js";

function variablesFor(document: object | undefined, docRef?: string): Record<string, string | number> {
	return QueryVariables.forDocument("Product_DM", docRef, document, productDocumentModel());
}

function productDocumentModel(): DocumentModel {
	return {
		header: { id: "Product_DM", modelType: "document", modelVersion: "1" },
		content: {
			modelInfo: {},
			modelConfig: { timeZone: "UTC" },
			documentUniquenessCriteria: [],
			modelRoot: group("RootGroup", 1, [
				group("Product", 1, [
					field("Type", "StringType"),
					field("Note", "StringType"),
					field("Tags", "StringType"),
					field("Size", "NumberType"),
					dateField("Released"),
					field("Discontinued", "BooleanType"),
					group("Vendor", 1, [field("Name", "StringType")]),
					group("Variants", 5, [field("Color", "StringType")])
				]),
				group("__meta", 1, [field("docRef", "StringType")])
			])
		}
	};
}

type ScalarFieldType =
	| DocumentModel.BooleanType["type"]
	| DocumentModel.StringType["type"]
	| DocumentModel.NumberType["type"];

function field(name: string, fieldType: ScalarFieldType): DocumentModel.Field {
	return { type: "Field", id: name, name, fieldType: { type: fieldType } as DocumentModel.FieldType };
}

function dateField(name: string): DocumentModel.Field {
	return {
		type: "Field",
		id: name,
		name,
		fieldType: { type: "DateType", format: "yyyy-MM-dd", datePrecision: "FULL" }
	};
}

function group(name: string, repeatability: number, elements: readonly DocumentModel.Element[]): DocumentModel.Group {
	return { type: "Group", id: name, name, repeatability, elements };
}

describe("com.mgmtp.a12.relationshipengine-core.store.utils.parentDocumentVariables", () => {
	it("emits the docRef entry when a docRef is known", () => {
		expect(variablesFor(undefined, "doc-1")).toEqual({ "Product_DM/__meta/docRef": "doc-1" });
	});

	it("omits the docRef entry when no docRef is known", () => {
		expect(variablesFor(undefined)).toEqual({});
	});

	it("emits one entry per scalar field, keyed by document model and full path", () => {
		const variables = variablesFor({ Product: { Type: "Footwear", Size: 42 } }, "doc-1");

		expect(variables["Product_DM/__meta/docRef"]).toBe("doc-1");
		expect(variables["Product_DM/Product/Type"]).toBe("Footwear");
		expect(variables["Product_DM/Product/Size"]).toBe(42);
	});

	it("descends into non-repeatable groups", () => {
		expect(variablesFor({ Product: { Vendor: { Name: "ACME" } } })["Product_DM/Product/Vendor/Name"]).toBe("ACME");
	});

	it("emits no entry for fields inside a repeatable group", () => {
		const document = { Product: { Variants: [{ Color: "red" }, { Color: "blue" }] } };
		const keys = Object.keys(variablesFor(document));

		expect(keys.filter((key) => key.includes("Variants"))).toEqual([]);
	});

	it("emits no entry for a multi-value field", () => {
		expect(variablesFor({ Product: { Tags: ["a", "b"] } })).not.toHaveProperty("Product_DM/Product/Tags");
	});

	it("emits no entry for an empty field", () => {
		const variables = variablesFor({ Product: { Type: "", Size: null, Note: undefined } });

		expect(variables).not.toHaveProperty("Product_DM/Product/Type");
		expect(variables).not.toHaveProperty("Product_DM/Product/Size");
		expect(variables).not.toHaveProperty("Product_DM/Product/Note");
	});

	it("emits no entry for a field the document instance omits entirely", () => {
		const variables = variablesFor({ Product: { Type: "Footwear" } });

		expect(variables).not.toHaveProperty("Product_DM/Product/Note");
		expect(variables).not.toHaveProperty("Product_DM/Product/Vendor/Name");
	});

	it("leaves the placeholder of an empty field in the constraint unchanged", () => {
		const placeholder = "${Product_DM, [/Product/Type]}";
		const query = {
			targetDocumentModel: "Category_DM",
			constraint: QueryBuilder.exactMatch("/Category/AcceptedType", placeholder).build()
		} as Query.QueryRoot;

		const replaced = QueryIntrospection.replaceVariables(query, variablesFor({ Product: { Type: "" } }, "doc-1"));

		expect((replaced.constraint as Query.ExactMatchOperator).value).toBe(placeholder);
	});

	it("formats a date field with the model's own date format, as the save path does", () => {
		const document = { Product: { Released: new Date(Date.UTC(2026, 2, 14)) } };

		expect(variablesFor(document)["Product_DM/Product/Released"]).toBe("2026-03-14");
	});

	it("formats a boolean field as data services' lowercase literal", () => {
		expect(variablesFor({ Product: { Discontinued: false } })["Product_DM/Product/Discontinued"]).toBe("false");
		expect(variablesFor({ Product: { Discontinued: true } })["Product_DM/Product/Discontinued"]).toBe("true");
	});

	it("lets the explicit docRef win over a docRef inside the document", () => {
		expect(variablesFor({ __meta: { docRef: "stale" } }, "doc-1")["Product_DM/__meta/docRef"]).toBe("doc-1");
	});

	it("emits only the docRef entry when no document model is available", () => {
		const variables = QueryVariables.forDocument("Product_DM", "doc-1", { Product: { Type: "Footwear" } }, undefined);

		expect(variables).toEqual({ "Product_DM/__meta/docRef": "doc-1" });
	});

	it("leaves a placeholder naming another document model unresolved", () => {
		const placeholder = "${Other_DM, [/Product/Type]}";
		const query = {
			targetDocumentModel: "Category_DM",
			constraint: QueryBuilder.exactMatch("/Category/AcceptedType", placeholder).build()
		} as Query.QueryRoot;
		const variables = variablesFor({ Product: { Type: "Footwear" } }, "doc-1");

		const replaced = QueryIntrospection.replaceVariables(query, variables);

		expect((replaced.constraint as Query.ExactMatchOperator).value).toBe(placeholder);
	});
});

// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";

import { relshPathToModelPath } from "../../../internal/cdm/cdd/core/index.js";
import { deserializeDocumentModel } from "../../../internal/cdm/commons/modelUtils.js";
import contractCDM from "../testData/ContractCDM.json" with { type: "json" };

import TestModel from "./TestModel.json" with { type: "json" };

describe("com.mgmtp.a12.client.extensions.cdm", () => {
	describe("relshPathToModelPath", () => {
		describe("ContractCDM", () => {
			const modelRoot = deserializeDocumentModel(contractCDM).content.modelRoot;
			test("root", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/");
				expect(modelPath).toEqual([]);
			});
			test("top level relsh", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/CoInsurer");
				expect(modelPath).toEqual(ModelPath.fromString("CoInsurer"));
			});
			test("nested relsh", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/CoInsurer/Location");
				expect(modelPath).toEqual(ModelPath.fromString("CoInsurer/Location"));
			});
			test("non-existing, nested", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/CoInsurer/XXX");
				expect(modelPath).toEqual(undefined);
			});
			test("relshPath not starting with '/'", () => {
				const modelPath = relshPathToModelPath(modelRoot, "CoInsurer");
				expect(modelPath).toEqual(ModelPath.fromString("CoInsurer"));
			});
			test("relshPath is empty", () => {
				const modelPath = relshPathToModelPath(modelRoot, "");
				expect(modelPath).toEqual([]);
			});
		});

		describe("TestModel", () => {
			const modelRoot = deserializeDocumentModel(TestModel).content.modelRoot;
			test("top level relsh", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/RelshTopLevelGroup_Relsh");
				expect(modelPath).toEqual(ModelPath.fromString("RelshTopLevelGroup"));
			});
			test("nested relsh", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/RelshTopLevelGroup_Relsh/RelshNestedGroup_Relsh");
				expect(modelPath).toEqual(ModelPath.fromString("/RelshTopLevelGroup/RelshNestedGroup"));
			});
			test("mixed", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/RelshNestedGroup_Relsh/RelshNestedGroup_Relsh");
				expect(modelPath).toEqual(
					ModelPath.fromString(
						"/MixedTopLevelGroup/RegularNestedGroup/RelshNestedGroup/RegularNestedGroup/RelshNestedGroup"
					)
				);
			});
			test("non-existing, top level", () => {
				const modelPath = relshPathToModelPath(modelRoot, "/XXX");
				expect(modelPath).toEqual(undefined);
			});
		});
	});
});

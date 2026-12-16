// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi } from "vitest";

import type { Model as ModelAPI } from "@com.mgmtp.a12.base/base-model-api";
import { ModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { CddSelectors } from "../../../internal/cdm/cdd/redux/index.js";
import { MOCK_MODEL_GRAPH } from "../../mocks/relationships/ModelGraph.js";

import { FakeDataServices } from "./fakeDataServices.js";

export interface Scene {
	readonly rootModel: string;
	readonly modelsInScene: ModelAPI[];
	readonly modelsOf: (activityId: string) => { documentModel: DocumentModel; formModel: FormModel };
}

export const ACTIVITY_ID = "ROOT";

export function installScene(scene: Scene): void {
	// The document graph ranks links by Date.now(), and a test acts faster than that clock ticks.
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.spyOn(CddSelectors, "selectModelTuple").mockImplementation((_state, activityId) => scene.modelsOf(activityId));
	vi.spyOn(ModelSelectors, "allModelsInScene").mockReturnValue(() => scene.modelsInScene);
	vi.spyOn(ModelSelectors, "modelGraph").mockReturnValue(() => MOCK_MODEL_GRAPH);
}

export function newServer(scene: Scene): FakeDataServices {
	return new FakeDataServices(MOCK_MODEL_GRAPH, scene.modelsOf(ACTIVITY_ID).documentModel);
}

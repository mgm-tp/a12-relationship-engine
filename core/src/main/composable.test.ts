// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// Covers: withRelationshipEngine forwarding formEngine.middlewares.kernelOptionsProvider
//         into RelationshipEngineFactories.createSagas (A12RE-316)

import { vi, test, expect, describe, afterEach } from "vitest";

import { withRelationshipEngine, type ApplicationWithNewREConfig } from "./composable.js";
import { RelationshipEngineFactories } from "./factories.js";

function buildConfig(kernelOptionsProvider?: () => unknown): ApplicationWithNewREConfig {
	return {
		config: {},
		configured: { formEngine: true, overviewEngine: true },
		formEngine: kernelOptionsProvider ? { middlewares: { kernelOptionsProvider } } : undefined
	} as ApplicationWithNewREConfig;
}

describe("com.mgmtp.a12.relationshipengine-core.main.composable.withRelationshipEngine", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("forwards formEngine.middlewares.kernelOptionsProvider by reference into createSagas", () => {
		const provider = vi.fn();
		const createSagasSpy = vi.spyOn(RelationshipEngineFactories, "createSagas");

		withRelationshipEngine(buildConfig(provider));

		expect(createSagasSpy).toHaveBeenCalled();
		const [, options] = createSagasSpy.mock.calls[0];
		expect(options?.kernelOptionsProvider).toBe(provider);
	});

	test("does not throw and passes undefined kernelOptionsProvider when formEngine.middlewares is absent", () => {
		const createSagasSpy = vi.spyOn(RelationshipEngineFactories, "createSagas");

		expect(() => withRelationshipEngine(buildConfig())).not.toThrow();

		const [, options] = createSagasSpy.mock.calls[0];
		expect(options?.kernelOptionsProvider).toBeUndefined();
	});
});

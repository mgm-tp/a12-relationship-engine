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

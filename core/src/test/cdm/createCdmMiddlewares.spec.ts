// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe } from "vitest";

import type { KernelOptionsProvider } from "@com.mgmtp.a12.formengine/formengine-core";

vi.mock("@com.mgmtp.a12.formengine/formengine-core", async (importOriginal) => {
	// eslint-disable-next-line @typescript-eslint/consistent-type-imports
	const actual = await importOriginal<typeof import("@com.mgmtp.a12.formengine/formengine-core")>();

	return { ...actual, createEngineMiddlewares: vi.fn(actual.createEngineMiddlewares) };
});

import { createEngineMiddlewares } from "@com.mgmtp.a12.formengine/formengine-core";

import { createCdmMiddlewares } from "../../internal/cdm/index.js";

describe("com.mgmtp.a12.relationshipengine-core.internal.cdm.createCdmMiddlewares", () => {
	test("forwards kernelOptionsProvider by reference into createEngineMiddlewares", () => {
		const provider: KernelOptionsProvider = vi.fn();

		createCdmMiddlewares({ kernelOptionsProvider: provider });

		expect(createEngineMiddlewares).toHaveBeenCalled();
		const [options] = vi.mocked(createEngineMiddlewares).mock.calls[0];
		expect(options?.kernelOptionsProvider).toBe(provider);
	});

	test("does not throw and forwards undefined when called without options", () => {
		expect(() => createCdmMiddlewares()).not.toThrow();

		expect(createEngineMiddlewares).toHaveBeenCalled();
		const [options] = vi.mocked(createEngineMiddlewares).mock.calls[0];
		expect(options?.kernelOptionsProvider).toBeUndefined();
	});
});

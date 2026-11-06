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

// Covers: withChildActivityReadonly — clone-not-mutate, never-set-false, referential-identity guards.

import { test, expect, describe } from "vitest";

import type { FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { FormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";

import { withChildActivityReadonly } from "./withChildActivityReadonly.js";

type ScreenProps = FormModelMap.FormModelComponentProps<FormModel.Screen>;

function maybeFreeze<T extends Record<string, unknown>>(level: T, freeze: boolean): T {
	return freeze ? Object.freeze(level) : level;
}

function screenProps(readonly: boolean, freeze = false): ScreenProps {
	const ui = maybeFreeze({ readonly, disabled: false, sectionState: { section1: true } }, freeze);
	const state = maybeFreeze({ ui, siblingSliceUntouched: "sibling-slice" }, freeze);
	const renderOptions = maybeFreeze({ state, eventHandlers: { onFocus: "handler-marker" } }, freeze);
	const config = maybeFreeze({ renderOptions, parentPath: "root.parentPath" }, freeze);

	return maybeFreeze(
		{
			config,
			modelElement: { id: "screen-1", name: "screen" }
		},
		freeze
	) as unknown as ScreenProps;
}

describe("com.mgmtp.a12.relationshipengine-core.view.withChildActivityReadonly", () => {
	test("clones and forces readonly true when the app-owned readonly is false", () => {
		const props = screenProps(false);

		const result = withChildActivityReadonly(props);

		expect(result).not.toBe(props);
		expect(result.config.renderOptions.state.ui.readonly).toBe(true);
	});

	test("leaves the input object graph unchanged", () => {
		const props = screenProps(false);
		const snapshot = structuredClone(props);

		withChildActivityReadonly(props);

		expect(props).toEqual(snapshot);
	});

	test("clones every level on the path, never reusing the input's nested object references", () => {
		const props = screenProps(false);

		const result = withChildActivityReadonly(props);

		expect(result.config).not.toBe(props.config);
		expect(result.config.renderOptions).not.toBe(props.config.renderOptions);
		expect(result.config.renderOptions.state).not.toBe(props.config.renderOptions.state);
		expect(result.config.renderOptions.state.ui).not.toBe(props.config.renderOptions.state.ui);
	});

	test("returns the same reference when readonly is already true", () => {
		const props = screenProps(true);

		const result = withChildActivityReadonly(props);

		expect(result).toBe(props);
	});

	test("preserves sibling properties at every cloned level", () => {
		const props = screenProps(false);

		const result = withChildActivityReadonly(props);

		expect(result.modelElement).toEqual(props.modelElement);
		expect(result.config.parentPath).toEqual(props.config.parentPath);
		expect(result.config.renderOptions.eventHandlers).toEqual(props.config.renderOptions.eventHandlers);
		const siblingSlice = (state: unknown): string => (state as { siblingSliceUntouched: string }).siblingSliceUntouched;
		expect(siblingSlice(result.config.renderOptions.state)).toEqual(siblingSlice(props.config.renderOptions.state));
		expect(result.config.renderOptions.state.ui.disabled).toEqual(props.config.renderOptions.state.ui.disabled);
		expect(result.config.renderOptions.state.ui.sectionState).toEqual(props.config.renderOptions.state.ui.sectionState);
	});

	test("does not throw on a frozen input", () => {
		const props = screenProps(false, true);

		expect(() => withChildActivityReadonly(props)).not.toThrow();
		expect(withChildActivityReadonly(props).config.renderOptions.state.ui.readonly).toBe(true);
	});
});

// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type * as React from "react";

import { it, expect, describe } from "vitest";

import type { View, A12ApplicationConfig } from "@com.mgmtp.a12.client/client-core";

import {
	withCRUD,
	withCRUDViews,
	withOverviewCRUDView,
	withConfiguredFormCRUD,
	withConfiguredCRUDViews,
	withConfiguredOverviewCRUD,
	type ApplicationWithCRUDConfig
} from "../../../../applicationFactory.js";
import { CRUDViews } from "../../../../internal/views.js";

const overviewView = CRUDViews.OverviewEngineView as View.ViewComponent;

function toConfig(overrides: object = {}): ApplicationWithCRUDConfig {
	return { config: {}, configured: {}, ...overrides } as unknown as ApplicationWithCRUDConfig;
}

/** Resolves the view the way client-core does, applying any registered modification. */
function resolveView(cfg: A12ApplicationConfig, name: string): View.ViewComponent {
	const registered = cfg.config.views?.[name] as View.ViewComponent;
	const modifications = cfg.config.viewModifications?.filter((modification) => modification.name === name) ?? [];

	return modifications.reduce((view, { modify }) => modify(view), registered);
}

/** Renders a function view one level deep, to inspect the props it forwards. */
function renderShallow(View: View.ViewComponent, props: object): React.ReactElement {
	return (View as (p: object) => React.ReactElement)(props);
}

describe("com.mgmtp.a12.crud.lib.applicationFactory", () => {
	describe("withOverviewCRUDView", () => {
		it("registers the CRUD overview under the name OverviewCRUD", () => {
			const baseConfig = toConfig();

			const result = withOverviewCRUDView(baseConfig);

			expect(result.config.views?.["OverviewCRUD"]).toBe(overviewView);
			expect(baseConfig.config).toEqual({});
		});
	});

	describe("withConfiguredOverviewCRUD", () => {
		it("sets handleProgressIndicator on the registered CRUD overview", () => {
			expect(overviewView.handleProgressIndicator).toBe(true);
		});

		it("applies the configured overviewCRUD viewConfig as default props", () => {
			const cfg = withConfiguredOverviewCRUD(
				toConfig({
					config: { views: { OverviewCRUD: overviewView } },
					crud: { viewConfig: { overviewCRUD: { minimumBatchSize: 42 } } }
				})
			);

			const element = renderShallow(resolveView(cfg, "OverviewCRUD"), { name: "Test", activityId: "1" });

			expect(element.type).toBe(overviewView);
			expect(element.props).toMatchObject({ name: "Test", activityId: "1", minimumBatchSize: 42 });
		});

		// A12RE-335: the wrapper dropped the static, so the layouts wrapped the view themselves and the
		// overlay flickered over infinite-scroll rows. No early return here, so it needs no config to hit.
		it("keeps handleProgressIndicator on the configured view", () => {
			const cfg = withConfiguredOverviewCRUD(toConfig({ config: { views: { OverviewCRUD: overviewView } } }));

			const Configured = resolveView(cfg, "OverviewCRUD");

			expect(Configured).not.toBe(overviewView);
			expect(Configured.handleProgressIndicator).toBe(true);
		});

		it("carries over a removed handleProgressIndicator rather than forcing it on", () => {
			const Bare: View.ViewComponent = () => null;

			const cfg = withConfiguredOverviewCRUD(toConfig({ config: { views: { OverviewCRUD: Bare } } }));

			expect(resolveView(cfg, "OverviewCRUD").handleProgressIndicator).toBeUndefined();
		});
	});

	describe("withConfiguredFormCRUD", () => {
		it("applies the configured formCRUD viewConfig as default props", () => {
			const Form: View.ViewComponent = () => null;
			const cfg = withConfiguredFormCRUD(
				toConfig({
					config: { views: { FormCRUD: Form } },
					crud: { viewConfig: { formCRUD: { ariaLevel: 3 } } }
				})
			);

			const element = renderShallow(resolveView(cfg, "FormCRUD"), { name: "Test", activityId: "1" });

			expect(element.type).toBe(Form);
			expect(element.props).toMatchObject({ name: "Test", activityId: "1", ariaLevel: 3 });
		});

		it("preserves handleProgressIndicator when the wrapped view sets it", () => {
			const Flagged: View.ViewComponent = () => null;
			Flagged.handleProgressIndicator = true;

			const cfg = withConfiguredFormCRUD(toConfig({ config: { views: { FormCRUD: Flagged } } }));

			expect(resolveView(cfg, "FormCRUD").handleProgressIndicator).toBe(true);
		});
	});

	describe("withCRUDViews", () => {
		it("registers both CRUD views", () => {
			const result = withCRUDViews(toConfig());

			expect(result.config.views?.["OverviewCRUD"]).toBe(overviewView);
			expect(result.config.views?.["FormCRUD"]).toBeDefined();
		});
	});

	describe("withConfiguredCRUDViews", () => {
		it("registers a modification for both CRUD views", () => {
			const result = withConfiguredCRUDViews(toConfig());

			expect(result.config.viewModifications?.some((modification) => modification.name === "OverviewCRUD")).toBe(true);
			expect(result.config.viewModifications?.some((modification) => modification.name === "FormCRUD")).toBe(true);
		});
	});

	describe("withCRUD", () => {
		it("composes every slice and marks the feature configured", () => {
			const result = withCRUD(toConfig());

			expect(result.configured.crud).toBe(true);
			expect(result.config.additionalMiddlewares?.length).toBeGreaterThan(0);
			expect(result.config.customSagas?.length).toBeGreaterThan(0);
			expect(result.config.views?.["OverviewCRUD"]).toBe(overviewView);
		});

		it("keeps handleProgressIndicator on the view resolved from the all-in-one HOC", () => {
			const result = withCRUD(toConfig());

			expect(resolveView(result, "OverviewCRUD").handleProgressIndicator).toBe(true);
		});
	});
});

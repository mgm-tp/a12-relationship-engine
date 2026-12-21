// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, test, expect } from "vitest";

import { type Model } from "@com.mgmtp.a12.client/client-core";

import { Relationship } from "../../../../internal/relationship/index.js";

const details: object = {};
const binding: Model.Binding = { type: "any", elementId: "elementId", details };

const uiConfiguration: Relationship.UiConfiguration = {
	name: "name",
	metaInformation: { version: "1.0.0" },
	relationshipName: "relationshipName",
	targetRole: "targetRole",
	components: []
};
const uiConfigurationBinding: Relationship.UiConfigurationBinding = {
	...binding,
	type: "relationship",
	details: uiConfiguration
};

describe("com.mgmtp.a12.relationshipengine-core.lib.extensions.relationship.Relationship", () => {
	describe("UiConfigurationBinding", () => {
		describe("isInstance", () => {
			describe("binding is UiConfigurationBinding alike", () => {
				test(`returns true if in the details the version in the meta information equals "1.0.0"`, () => {
					expect(() => Relationship.UiConfigurationBinding.isInstance(uiConfigurationBinding))
						.to.not.throw()
						.and.be.equal(true);
				});

				test(`throws if in the details the version in the meta information does not equal "1.0.0"`, () => {
					expect(() =>
						Relationship.UiConfigurationBinding.isInstance({
							...uiConfigurationBinding,
							details: {
								...uiConfigurationBinding.details,
								metaInformation: {
									...uiConfigurationBinding.details.metaInformation,
									version: "1.0.1"
								}
							}
						})
					).to.throw();
				});
			});

			test("returns false if binding is not UiConfigurationBinding alike", () => {
				expect(() =>
					Relationship.UiConfigurationBinding.isInstance({
						...uiConfigurationBinding,
						type: binding.type
					})
				)
					.to.not.throw()
					.and.be.equal(false);
				expect(() =>
					Relationship.UiConfigurationBinding.isInstance({
						...uiConfigurationBinding,
						details: binding.details
					})
				)
					.to.not.throw()
					.and.be.equal(false);
			});
		});
	});

	describe("UiConfiguration", () => {
		describe("isInstance", () => {
			describe("configuration is UiConfiguration alike", () => {
				test(`returns true if the version in the meta information equals "1.0.0"`, () => {
					expect(() => Relationship.UiConfiguration.isInstance(uiConfiguration))
						.to.not.throw()
						.and.be.equal(true);
				});

				test(`throws if the version in the meta information does not equal "1.0.0"`, () => {
					expect(() =>
						Relationship.UiConfiguration.isInstance({
							...uiConfiguration,
							metaInformation: {
								...uiConfiguration.metaInformation,
								version: "1.0.1"
							}
						})
					).to.throw();
				});
			});

			test("returns false if configuration is not UiConfiguration alike", () => {
				expect(() => Relationship.UiConfiguration.isInstance(details))
					.to.not.throw()
					.and.be.equal(false);
			});
		});
	});
});

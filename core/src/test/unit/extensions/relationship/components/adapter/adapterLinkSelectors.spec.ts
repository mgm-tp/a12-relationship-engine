// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Relationship as RelationshipServerApi } from "@com.mgmtp.a12.dataservices/dataservices-access";

import {
	AdapterLink,
	type AdapterLink as AdapterLinkType
} from "../../../../../../internal/relationship/ui/components/adapter/adapterLinkSelectors.js";

describe("com.mgmtp.a12.relationshipengine-core.relationship-engine.AdapterLink.equal", () => {
	test("treats two links with differing relinked state as unequal", () => {
		const linkRef = createLinkRef();
		const document = {};

		const link = createAdapterLink({ linkRef, document, relinked: false });
		const relinkedLink = createAdapterLink({ linkRef, document, relinked: true });

		expect(AdapterLink.equal(link, relinkedLink)).toBe(false);
	});

	test("treats two otherwise-identical links with the same relinked state as equal", () => {
		const linkRef = createLinkRef();
		const document = {};

		const link = createAdapterLink({ linkRef, document, relinked: false });
		const sameLink = createAdapterLink({ linkRef, document, relinked: false });

		expect(AdapterLink.equal(link, sameLink)).toBe(true);
	});
});

function createAdapterLink(
	overrides: Partial<AdapterLinkType> & Pick<AdapterLinkType, "linkRef" | "document">
): AdapterLinkType {
	return {
		relinked: false,
		...overrides
	};
}

function createLinkRef(): RelationshipServerApi.LinkRef {
	return {
		id: "link-1",
		linkDescriptor: {
			relationshipModel: "testRelationshipModel",
			entities: [{ role: "target", docRef: "doc/1" }]
		}
	};
}

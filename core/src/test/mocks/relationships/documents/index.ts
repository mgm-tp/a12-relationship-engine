// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import * as AddressMocks from "./AddressMocks.js";
import * as BrandMocks from "./BrandMocks.js";
import * as BundleMocks from "./BundleMocks.js";
import * as BusinessPartnerMocks from "./BusinessPartnerMocks.js";
import * as CategoryMocks from "./CategoryMocks.js";
import * as LinkDocumentMocks from "./LinkDocumentMocks.js";
import * as ProductMocks from "./ProductMocks.js";

export const documentByType: {
	[key: string]:
		| {
				id: string;
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
				[key: string]: any;
		  }[]
		| undefined;
} = {
	Product: ProductMocks.documents,
	Brand: BrandMocks.documents,
	Bundle: BundleMocks.documents,
	ParentCategory: CategoryMocks.documents,
	ChildCategory: CategoryMocks.documents,
	businessPartner: BusinessPartnerMocks.documents,
	address: AddressMocks.documents
};

function getFirstEntity(role: string): Relationship.LinkEntitySpec {
	const documents = documentByType[role];
	return {
		docRef: documents?.[0].id ?? null,
		role: role
	};
}

export const firstProductEntity = getFirstEntity("Product");
export const firstBrandEntity = getFirstEntity("Brand");
export const firstBundleEntity = getFirstEntity("Bundle");
export const firstCategoryEntity = getFirstEntity("ParentCategory");

export const getLinkDocument = LinkDocumentMocks.getLinkDocument;

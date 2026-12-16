// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::requestSelectorMap[]

import { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	createCddDataProvider,
	RelationshipFactories,
	type RequestSelectorMap,
	DefaultRequestSelectorMap
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

/**
 * Extend the default RequestSelectorMap with small tweaks.
 *
 * - Add a default sort to loadCandidates/loadLinks when none is provided.
 * - Keep all other behaviors (including locale resolution for document mutations) intact by
 *   spreading the DefaultRequestSelectorMap.
 */
export const CustomRequestSelectorMap: RequestSelectorMap = {
	...DefaultRequestSelectorMap,
	loadCandidates: (config) => {
		const customSort: Query.Order[] = config.sort?.length
			? config.sort
			: [
					{
						field: "/product/sku",
						direction: Query.Direction.DESC,
						ignoreCase: false,
						nullHandling: Query.NullHandling.NULLS_LAST
					}
				];

		return DefaultRequestSelectorMap.loadCandidates({ ...config, sort: customSort });
	},
	loadLinks: (config) => {
		let constraint = config.constraint;

		if (config.targetDocumentModel === "Contract-document") {
			const mustBeActive: Query.ExactMatchOperator = {
				operator: Query.OPERATORS.EXACT_MATCH_OPERATOR,
				field: "/contract/status",
				value: "ACTIVE"
			};
			constraint = constraint
				? { operator: Query.OPERATORS.AND_OPERATOR, operands: [constraint, mustBeActive] }
				: mustBeActive;
		}

		return DefaultRequestSelectorMap.loadLinks({ ...config, constraint });
	}
};
// end::requestSelectorMap[]

// tag::injectRelationship[]

// Provide the custom map to the Relationship data provider
RelationshipFactories.createRelationshipDataProvider({ requestSelectorMap: CustomRequestSelectorMap });
// end::injectRelationship[]

// tag::injectCdm[]

// Provide the same custom map to the CDM data provider
createCddDataProvider({ requestSelectorMap: CustomRequestSelectorMap });
// end::injectCdm[]

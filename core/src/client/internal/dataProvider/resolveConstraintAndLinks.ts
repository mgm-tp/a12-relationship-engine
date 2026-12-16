// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import { QueryIntrospection } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { QueryVariables } from "../../../store/index.js";

export interface ParentQueryVariablesInput {
	readonly sourceDM: string | undefined;
	readonly sourceDocRef: string | undefined;
	readonly parentDocument: object | undefined;
	readonly parentDocumentModel: DocumentModel | undefined;
	readonly baseRequestQuery: Query.QueryRoot;
}

/** An unresolved placeholder stays untouched. */
export function resolveConstraintAndLinks(input: ParentQueryVariablesInput): {
	constraint: Query.Operator | undefined;
	links: Query.QueryLink[] | undefined;
} {
	const { sourceDM, sourceDocRef, parentDocument, parentDocumentModel, baseRequestQuery } = input;
	const variables: QueryVariables.Values = sourceDM
		? QueryVariables.forDocument(sourceDM, sourceDocRef, parentDocument, parentDocumentModel)
		: {};
	const replaced = QueryIntrospection.replaceVariables(baseRequestQuery, variables);

	return { constraint: replaced.constraint, links: replaced.links };
}

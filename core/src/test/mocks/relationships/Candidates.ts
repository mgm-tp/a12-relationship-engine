// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { documentByType } from "./documents/index.js";

export function createInstanceCandidates(params: {
	relationshipModelName: string;
	sourceEntity: Relationship.LinkEntitySpec;
	targetRole: string;
}): Relationship.Candidate[] {
	const { relationshipModelName, sourceEntity, targetRole } = params;

	return createCandidates({
		relationshipModelName,
		sourceEntity,
		targetRole,
		targetDocuments: documentByType[targetRole] || []
	});
}

function createCandidates(params: {
	relationshipModelName: string;
	sourceEntity: Relationship.LinkEntitySpec;
	targetRole: string;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	targetDocuments: { [key: string]: any }[];
}): Relationship.Candidate[] {
	const { relationshipModelName, sourceEntity, targetRole, targetDocuments } = params;

	return targetDocuments.map<Relationship.Candidate>((document, documentIndex) => ({
		linkRef: {
			linkDescriptor: {
				relationshipModel: relationshipModelName,
				entities: [
					{
						...sourceEntity,
						modelName: ""
					},
					{
						role: targetRole,
						modelName: "",
						docRef: document.id || null
					}
				]
			},
			id: documentIndex === 0 ? "1" : null
		},

		document: {
			target: {
				...document
			}
		}
	}));
}

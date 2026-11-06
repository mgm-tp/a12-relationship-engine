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

import type { Query } from "@com.mgmtp.a12.dataservices/dataservices-access";

/**
 * Collects the variables-map keys a query references — one per placeholder in its constraint and
 * links, in the format `${documentModelName}${fieldPath}` (no separator inserted; the path carries
 * its own leading slash).
 *
 * @internal
 */
export function queryVariableKeys(query: Query.QueryRoot): ReadonlySet<string> {
	const keys = new Set<string>();

	if (query.constraint) {
		collectConstraintVariableKeys(query.constraint, keys);
	}

	query.links?.forEach(function collectLink(link) {
		collectLinkVariableKeys(link, keys);
	});

	return keys;
}

function collectLinkVariableKeys(link: Query.QueryLink, keys: Set<string>): void {
	if (link.constraint) {
		collectConstraintVariableKeys(link.constraint, keys);
	}

	if (link.linkDocumentConstraint) {
		collectConstraintVariableKeys(link.linkDocumentConstraint, keys);
	}

	link.links?.forEach(function collectNestedLink(nested) {
		collectLinkVariableKeys(nested, keys);
	});
}

// Mirrors the traversal of `QueryIntrospection.replaceVariables`: the same operators carry
// placeholders, and querymodel-core exports neither the traversal nor its pattern.
function collectConstraintVariableKeys(operator: Query.Operator, keys: Set<string>): void {
	switch (operator.operator) {
		case "and":
		case "or":
			operator.operands.forEach(function collectOperand(operand) {
				collectConstraintVariableKeys(operand, keys);
			});
			break;
		case "not":
			collectConstraintVariableKeys(operator.operand, keys);
			break;
		case "has":
			if (operator.constraint) {
				collectConstraintVariableKeys(operator.constraint, keys);
			}

			if (operator.linkDocumentConstraint) {
				collectConstraintVariableKeys(operator.linkDocumentConstraint, keys);
			}

			break;
		case "exact_match":
			addVariableKey(operator.value, keys);
			break;
		case "double_range":
		case "date_range":
		case "datefragment_range":
			addVariableKey(operator.from, keys);
			addVariableKey(operator.to, keys);
			break;
		default:
			break;
	}
}

/** Copy of the pattern in querymodel-core's `query-introspection.ts`, which does not export it. */
const VARIABLE_PATTERN = /^\$\{(?<documentModelName>[^,]+?)\s*,\s*\[(?<path>[^\]]+)\]\}$/;

function addVariableKey(value: string | number | undefined, keys: Set<string>): void {
	if (typeof value !== "string") {
		return;
	}

	const match = VARIABLE_PATTERN.exec(value);

	if (match?.groups?.documentModelName && match.groups.path) {
		const { documentModelName, path } = match.groups;

		// Mirrors `resolveVariable` in querymodel-core's query-introspection.js verbatim: no
		// separator is inserted, so the modeller must write the leading slash for the key to match.
		keys.add(`${documentModelName}${path}`);
	}
}

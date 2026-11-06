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

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

type LinkEntity = Relationship.LinkEntitySpec;

/**
 * Predicate over a single link entity, or `undefined` to mean "no criterion for this side" —
 * trivially satisfied and not contributing to the distinctness requirement below.
 * @internal
 */
export type LinkEntityCriterion = ((entity: LinkEntity) => boolean) | undefined;

/**
 * Single source of truth for the link-participant matching contract shared by `link/base.ts`'s
 * `matches` (`linkByParticipants`), `link/links.ts`'s `matchesLinkTarget`, and
 * `changelog/lifecycle.ts`'s `resolveTargetDocRef`: when both a source and a target
 * criterion are specified, they must be satisfied by two different entities of the link, not the
 * same entity satisfying both. Without this, a self-referential relationship (source and target
 * roles sharing a document model, e.g. `CategoryCategory`) can let one entity be misreported as
 * both the source and the target. `sourceMatches` `undefined` skips the exclusion and returns the
 * first entity satisfying `targetMatches`. Checks every source-satisfying entity in turn (not just
 * the first): whether a match exists is order-independent, but which specific entity is returned
 * when multiple valid distinct pairs exist may still vary with entity order (this is still
 * strictly more consistent than the pre-fix implementation).
 * @internal
 */
export function findDistinctTargetEntity(
	entities: readonly LinkEntity[],
	sourceMatches: LinkEntityCriterion,
	targetMatches: (entity: LinkEntity) => boolean
): LinkEntity | undefined {
	if (!sourceMatches) {
		return entities.find(targetMatches);
	}

	for (let sourceIndex = 0; sourceIndex < entities.length; sourceIndex += 1) {
		if (!sourceMatches(entities[sourceIndex])) {
			continue;
		}

		const target = entities.find((entity, index) => index !== sourceIndex && targetMatches(entity));

		if (target) {
			return target;
		}
	}

	return undefined;
}

/**
 * Whether a link's entities satisfy both `sourceMatches` and `targetMatches`, requiring two
 * distinct entities when both criteria are given (see `findDistinctTargetEntity`). Either
 * criterion may be `undefined` to opt that side out of matching entirely, matching each call
 * site's own "filter omitted" contract.
 * @internal
 */
export function matchesDistinctParticipants(
	entities: readonly LinkEntity[],
	sourceMatches: LinkEntityCriterion,
	targetMatches: LinkEntityCriterion
): boolean {
	if (sourceMatches && targetMatches) {
		return findDistinctTargetEntity(entities, sourceMatches, targetMatches) !== undefined;
	}

	if (sourceMatches) {
		return entities.some(sourceMatches);
	}

	if (targetMatches) {
		return entities.some(targetMatches);
	}

	return true;
}

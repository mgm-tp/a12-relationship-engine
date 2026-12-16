// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::componentMap[]
import { useMemo } from "react";

import {
	DefaultComponentMap as DefaultOverviewEngineComponentMap,
	type Pagination
} from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import {
	DefaultComponentMap,
	OverviewEngineNG,
	RelationshipEngineFactories
} from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

function CompactPagination(props: Pagination.PropsType) {
	return (
		<div style={{ fontSize: "0.75rem" }}>
			<DefaultOverviewEngineComponentMap.Pagination {...props} />
		</div>
	);
}

function MyOverviewEngine(props: OverviewEngineNG.Props) {
	const componentMap = useMemo(
		() => ({ ...(props.componentMap ?? DefaultOverviewEngineComponentMap), Pagination: CompactPagination }),
		[props.componentMap]
	);

	return <OverviewEngineNG {...props} componentMap={componentMap} />;
}

const customFormModelMap = RelationshipEngineFactories.createFormModelMap({
	componentMap: { ...DefaultComponentMap, OverviewEngine: MyOverviewEngine }
});
// end::componentMap[]

// tag::widgetMap[]
import { DefaultWidgetMap as DefaultOverviewEngineWidgetMap } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { PaginationProps } from "@com.mgmtp.a12.widgets/widgets-core";

function InputPagination(props: PaginationProps) {
	return <DefaultOverviewEngineWidgetMap.Pagination {...props} type="input" />;
}

function MyOverviewEngineWithWidgets(props: OverviewEngineNG.Props) {
	const widgetMap = useMemo(
		() => ({ ...(props.widgetMap ?? DefaultOverviewEngineWidgetMap), Pagination: InputPagination }),
		[props.widgetMap]
	);

	return <OverviewEngineNG {...props} widgetMap={widgetMap} />;
}

const customFormModelMapWithWidgets = RelationshipEngineFactories.createFormModelMap({
	componentMap: { ...DefaultComponentMap, OverviewEngine: MyOverviewEngineWithWidgets }
});
// end::widgetMap[]

export { MyOverviewEngine, customFormModelMap, MyOverviewEngineWithWidgets, customFormModelMapWithWidgets };

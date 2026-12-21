// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type PropsWithChildren } from "react";
import { Provider } from "react-redux";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { StyleSheetManager, ThemeProvider } from "styled-components";

import {
	defaultDataFormats,
	defaultLocalizerFactory,
	defaultValueConversion,
	type Locale
} from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react/lib/main/index.js";
import {
	shouldForwardProp,
	SizeContext,
	type SizeContextProps,
	useWindowSize,
	GlobalStyles,
	defaultTheme
} from "@com.mgmtp.a12.widgets/widgets-core";

export function TestWrapper(props: PropsWithChildren): React.ReactNode {
	const store = configureStore<object>()();
	return (
		<Provider store={store}>
			<TestInnerWrapper>{props.children}</TestInnerWrapper>
		</Provider>
	);
}

function TestInnerWrapper(props: PropsWithChildren) {
	const windowSize = useWindowSize();
	const sizeContextValue: SizeContextProps = { currentSize: windowSize.breakPoint.size };

	const locale: Locale = { language: "en", country: "US" };
	const dataFormats = defaultDataFormats(locale);
	const conversion = defaultValueConversion(dataFormats);
	const localizerContextValue: LocalizerContext.Type = {
		locale,
		dataFormats,
		conversion,
		localizer: defaultLocalizerFactory({
			locale,
			conversion,
			dataFormats
		})
	};

	return (
		<SizeContext.Provider value={sizeContextValue}>
			<StyleSheetManager shouldForwardProp={shouldForwardProp}>
				<ThemeProvider theme={defaultTheme}>
					<GlobalStyles />
					<LocalizerContext.Provider value={localizerContextValue}>{props.children}</LocalizerContext.Provider>
				</ThemeProvider>
			</StyleSheetManager>
		</SizeContext.Provider>
	);
}

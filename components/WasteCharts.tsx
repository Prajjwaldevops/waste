import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { VictoryPie, VictoryChart, VictoryLine, VictoryBar, VictoryAxis, VictoryTheme } from 'victory-native';

interface PieChartData {
  x: string;
  y: number;
  color?: string;
}

interface PieChartProps {
  data: PieChartData[];
  title: string;
  size?: number;
}

export const WastePieChart: React.FC<PieChartProps> = ({ data, title, size = 200 }) => {
  return (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>{title}</Text>
      <VictoryPie
        data={data}
        width={size}
        height={size}
        colorScale={data.map(d => d.color || '#00d4ff')}
        innerRadius={40}
        padAngle={2}
        labels={({ datum }) => `${datum.x}: ${datum.y}`}
        labelRadius={size * 0.35}
        style={{
          labels: {
            fill: '#fff',
            fontSize: 12,
            fontWeight: 'bold'
          }
        }}
        theme={VictoryTheme.material}
      />
    </View>
  );
};

interface LineChartProps {
  data: { x: string | number; y: number }[];
  title: string;
  yAxisLabel: string;
  height?: number;
}

export const WasteLineChart: React.FC<LineChartProps> = ({
  data,
  title,
  yAxisLabel,
  height = 200
}) => {
  return (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>{title}</Text>
      <VictoryChart
        theme={VictoryTheme.material}
        height={height}
        domainPadding={{ x: 10, y: 10 }}
      >
        <VictoryAxis
          style={{
            axis: { stroke: 'rgba(255,255,255,0.3)' },
            tickLabels: { fill: '#fff', fontSize: 10 },
            grid: { stroke: 'rgba(255,255,255,0.1)' }
          }}
        />
        <VictoryAxis
          dependentAxis
          label={yAxisLabel}
          style={{
            axis: { stroke: 'rgba(255,255,255,0.3)' },
            tickLabels: { fill: '#fff', fontSize: 10 },
            grid: { stroke: 'rgba(255,255,255,0.1)' },
            axisLabel: { fill: '#fff', fontSize: 12 }
          }}
        />
        <VictoryLine
          data={data}
          style={{
            data: { stroke: '#00d4ff', strokeWidth: 3 }
          }}
          interpolation="monotoneX"
        />
      </VictoryChart>
    </View>
  );
};

interface BarChartProps {
  data: { x: string; y: number }[];
  title: string;
  height?: number;
}

export const WasteBarChart: React.FC<BarChartProps> = ({
  data,
  title,
  height = 200
}) => {
  return (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>{title}</Text>
      <VictoryChart
        theme={VictoryTheme.material}
        height={height}
        domainPadding={{ x: 20, y: 10 }}
      >
        <VictoryAxis
          style={{
            axis: { stroke: 'rgba(255,255,255,0.3)' },
            tickLabels: { fill: '#fff', fontSize: 10 },
            grid: { stroke: 'rgba(255,255,255,0.1)' }
          }}
        />
        <VictoryAxis
          dependentAxis
          style={{
            axis: { stroke: 'rgba(255,255,255,0.3)' },
            tickLabels: { fill: '#fff', fontSize: 10 },
            grid: { stroke: 'rgba(255,255,255,0.1)' }
          }}
        />
        <VictoryBar
          data={data}
          style={{
            data: { fill: '#00d4ff', fillOpacity: 0.7 }
          }}
        />
      </VictoryChart>
    </View>
  );
};

const styles = StyleSheet.create({
  chartContainer: {
    alignItems: 'center',
    marginVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.2)',
  },
  chartTitle: {
    color: '#cfe6ff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
});

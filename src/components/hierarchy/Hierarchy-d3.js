import * as d3 from 'd3'

const STATE_REGION_MAP = {
    "1": "South", "2": "West", "4": "West", "5": "South", "6": "West", "8": "West", "9": "Northeast",
    "10": "South", "11": "South", "12": "South", "13": "South", "15": "West", "16": "West", "17": "Midwest",
    "18": "Midwest", "19": "Midwest", "20": "Midwest", "21": "South", "22": "South", "23": "Northeast",
    "24": "South", "25": "Northeast", "26": "Midwest", "27": "Midwest", "28": "South", "29": "Midwest",
    "30": "West", "31": "Midwest", "32": "West", "33": "Northeast", "34": "Northeast", "35": "West",
    "36": "Northeast", "37": "South", "38": "Midwest", "39": "Midwest", "40": "South", "41": "West",
    "42": "Northeast", "44": "Northeast", "45": "South", "46": "Midwest", "47": "South", "48": "South",
    "49": "West", "50": "Northeast", "51": "South", "53": "West", "54": "South", "55": "Midwest",
    "56": "West"
};

class HierarchyD3 {
    margin = {top: 20, right: 10, bottom: 10, left: 10};
    size;
    height;
    width;
    svg;
    chartG;
    controllerMethods = null;
    selectedIndexSet = new Set();
    hoveredIndex = null;
    regionColorScale;
    currentLayoutType = null;
    renderedLayoutType = null;

    constructor(el){
        this.el=el;
    };

    create = function (config) {
        this.size = {width: config.size.width, height: config.size.height};

        this.width = this.size.width - this.margin.left - this.margin.right;
        this.height = this.size.height - this.margin.top - this.margin.bottom;

        this.svg=d3.select(this.el).append("svg")
            .attr("width", this.width + this.margin.left + this.margin.right)
            .attr("height", this.height + this.margin.top + this.margin.bottom)
            .append("g")
            .attr("class","hierarchySvgG")
            .attr("transform", "translate(" + this.margin.left + "," + this.margin.top + ")");

        this.chartG = this.svg.append("g")
            .attr("class","chartG");

        this.regionColorScale = d3.scaleOrdinal()
            .domain(["Northeast", "Midwest", "South", "West", "Unknown"])
            .range(["#ec4899", "#16a34a", "#f59e0b", "#2563eb", "#94a3b8"]);
    }

    buildHierarchyData(visData){
        const filteredData = visData.filter((item) =>
            item.state !== undefined && item.state !== null && item.state !== '?' &&
            item.communityname !== undefined && item.communityname !== null && item.communityname !== '?'
        );

        const stateGroup = d3.group(filteredData, (item) => String(item.state));
        const children = Array.from(stateGroup, ([state, items]) => {
            return {
                name: state,
                children: items.map((item) => ({
                    name: item.communityname,
                    value: Number.isFinite(item.population) ? item.population : 0.01,
                    itemData: item
                }))
            }
        });

        return {
            name: 'Communities',
            children
        };
    }

    getNodePayload(nodeData){
        if(nodeData.depth === 1){
            return {
                type: 'state',
                items: nodeData.leaves().map((leaf) => leaf.data.itemData)
            };
        }
        if(nodeData.depth >= 2){
            return {
                type: 'leaf',
                item: nodeData.data.itemData
            };
        }
        return {type: 'root'};
    }

    getStateKeyFromNode(nodeData){
        if(nodeData.depth === 1){
            return String(nodeData.data.name);
        }
        if(nodeData.depth >= 2){
            const stateNode = nodeData.ancestors().find((ancestor) => ancestor.depth === 1);
            if(stateNode){
                return String(stateNode.data.name);
            }
        }
        return 'Unknown';
    }

    getRegionFromStateKey(stateKey){
        return STATE_REGION_MAP[stateKey] ?? "Unknown";
    }

    getRegionColorFromNode(nodeData){
        const stateKey = this.getStateKeyFromNode(nodeData);
        const region = this.getRegionFromStateKey(stateKey);
        return this.regionColorScale(region);
    }

    getNodeFill(nodeData){
        const stateColor = this.getRegionColorFromNode(nodeData);
        if(this.currentLayoutType === 'pack'){
            if(nodeData.depth === 1){
                return d3.interpolateRgb('#ffffff', stateColor)(0.12);
            }
            if(nodeData.depth >= 2){
                return d3.interpolateRgb('#ffffff', stateColor)(0.55);
            }
            return '#f1f5f9';
        }
        if(nodeData.depth === 1){
            return stateColor;
        }
        if(nodeData.depth >= 2){
            const value = nodeData.data.itemData?.ViolentCrimesPerPop;
            const normalizedValue = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0.5;
            const mixFactor = 0.35 + (normalizedValue * 0.5);
            return d3.interpolateRgb('#ffffff', stateColor)(mixFactor);
        }
        return '#f1f5f9';
    }

    renderTreemap(root){
        d3.treemap()
            .size([this.width, this.height])
            .paddingInner(2)
            .paddingOuter(2)(root);

        this.chartG.selectAll('.nodeG')
            .data(root.descendants().filter((nodeData) => nodeData.depth > 0), (nodeData) => nodeData.ancestors().map((node) => node.data.name).reverse().join('|'))
            .join(
                (enter) => {
                    const nodeG = enter.append('g')
                        .attr('class', 'nodeG')
                        .attr('transform', (nodeData) => 'translate(' + nodeData.x0 + ',' + nodeData.y0 + ')')
                        .on('click', (event, nodeData) => {
                            this.controllerMethods.handleOnNodeClick(this.getNodePayload(nodeData));
                        })
                        .on('mouseenter', (event, nodeData) => {
                            this.controllerMethods.handleOnNodeMouseEnter(this.getNodePayload(nodeData));
                        })
                        .on('mouseleave', () => {
                            this.controllerMethods.handleOnNodeMouseLeave();
                        });

                    nodeG.append('rect')
                        .attr('class', 'nodeShape')
                        .attr('width', (nodeData) => Math.max(0, nodeData.x1 - nodeData.x0))
                        .attr('height', (nodeData) => Math.max(0, nodeData.y1 - nodeData.y0))
                        .attr('fill', (nodeData) => this.getNodeFill(nodeData));

                    nodeG.append('text')
                        .attr('class', 'nodeLabel')
                        .attr('x', 4)
                        .attr('y', 14)
                        .text((nodeData) => nodeData.depth === 1 ? String(nodeData.data.name) : String(nodeData.data.name).slice(0, 16));

                    return nodeG;
                },
                (update) => {
                    update
                        .transition().duration(500)
                        .attr('transform', (nodeData) => 'translate(' + nodeData.x0 + ',' + nodeData.y0 + ')');

                    update.select('.nodeShape')
                        .transition().duration(500)
                        .attr('width', (nodeData) => Math.max(0, nodeData.x1 - nodeData.x0))
                        .attr('height', (nodeData) => Math.max(0, nodeData.y1 - nodeData.y0))
                        .attr('fill', (nodeData) => this.getNodeFill(nodeData));

                    update.select('.nodeLabel')
                        .text((nodeData) => nodeData.depth === 1 ? String(nodeData.data.name) : String(nodeData.data.name).slice(0, 16));

                    return update;
                },
                (exit) => exit.remove()
            );
    }

    renderPack(root){
        d3.pack()
            .size([this.width, this.height])
            .padding(2)(root);

        this.chartG.selectAll('.nodeG')
            .data(root.descendants().filter((nodeData) => nodeData.depth > 0), (nodeData) => nodeData.ancestors().map((node) => node.data.name).reverse().join('|'))
            .join(
                (enter) => {
                    const nodeG = enter.append('g')
                        .attr('class', 'nodeG')
                        .attr('transform', (nodeData) => 'translate(' + nodeData.x + ',' + nodeData.y + ')')
                        .on('click', (event, nodeData) => {
                            this.controllerMethods.handleOnNodeClick(this.getNodePayload(nodeData));
                        })
                        .on('mouseenter', (event, nodeData) => {
                            this.controllerMethods.handleOnNodeMouseEnter(this.getNodePayload(nodeData));
                        })
                        .on('mouseleave', () => {
                            this.controllerMethods.handleOnNodeMouseLeave();
                        });

                    nodeG.append('circle')
                        .attr('class', 'nodeShape')
                        .attr('r', (nodeData) => nodeData.r)
                        .attr('fill', (nodeData) => this.getNodeFill(nodeData));

                    nodeG.append('text')
                        .attr('class', 'nodeLabel')
                        .attr('text-anchor', 'middle')
                        .attr('y', 4)
                        .text((nodeData) => {
                            if(nodeData.depth === 1){
                                return String(nodeData.data.name);
                            }
                            const communityName = String(nodeData.data.name);
                            return communityName.length > 18 ? `${communityName.slice(0, 18)}...` : communityName;
                        });

                    return nodeG;
                },
                (update) => {
                    update
                        .transition().duration(500)
                        .attr('transform', (nodeData) => 'translate(' + nodeData.x + ',' + nodeData.y + ')');

                    update.select('.nodeShape')
                        .transition().duration(500)
                        .attr('r', (nodeData) => nodeData.r)
                        .attr('fill', (nodeData) => this.getNodeFill(nodeData));

                    update.select('.nodeLabel')
                        .text((nodeData) => {
                            if(nodeData.depth === 1){
                                return String(nodeData.data.name);
                            }
                            const communityName = String(nodeData.data.name);
                            return communityName.length > 18 ? `${communityName.slice(0, 18)}...` : communityName;
                        });

                    return update;
                },
                (exit) => exit.remove()
            );
    }

    highlightSelectedItems(selectedItems){
        this.selectedIndexSet = new Set(selectedItems.map((item) => item.index));
        this.applyNodeStyles();
    }

    highlightHoveredItem(hoveredItem){
        this.hoveredIndex = hoveredItem ? hoveredItem.index : null;
        this.applyNodeStyles();
    }

    applyNodeStyles(){
        const hasSelection = this.selectedIndexSet.size > 0;

        this.chartG.selectAll('.nodeG')
            .style('opacity', (nodeData) => {
                if(nodeData.depth === 1){
                    if(!hasSelection){
                        return 0.95;
                    }
                    const hasMatchingLeaf = nodeData.leaves().some((leaf) => this.selectedIndexSet.has(leaf.data.itemData.index));
                    return hasMatchingLeaf ? 1 : 0.45;
                }
                const index = nodeData.data.itemData.index;
                if(this.hoveredIndex === index){
                    return 1;
                }
                if(!hasSelection){
                    return 1;
                }
                return this.selectedIndexSet.has(index) ? 1 : 0.1;
            })
            .select('.nodeShape')
            .attr('stroke-width', (nodeData) => {
                if(this.currentLayoutType === 'pack'){
                    return nodeData.depth === 1 ? 2 : 0.6;
                }
                if(nodeData.depth === 1){
                    return 1;
                }
                const index = nodeData.data.itemData.index;
                const isSelected = this.selectedIndexSet.has(index);
                const isHovered = this.hoveredIndex === index;
                return (isSelected || isHovered) ? 2 : 0;
            })
            .attr('stroke', (nodeData) => {
                if(nodeData.depth === 1){
                    return d3.color(this.getRegionColorFromNode(nodeData)).darker(0.7).formatHex();
                }
                if(this.currentLayoutType === 'pack'){
                    return d3.color(this.getRegionColorFromNode(nodeData)).darker(0.25).formatHex();
                }
                if(this.hoveredIndex === nodeData.data.itemData.index){
                    return '#111111';
                }
                return d3.color(this.getRegionColorFromNode(nodeData)).darker(1).formatHex();
            });

        // On masque les labels par defaut pour eviter la surcharge visuelle.
        // On affiche seulement les elements selectionnes (et survoles en mode pack).
        this.chartG.selectAll('.nodeLabel')
            .style('display', (nodeData) => {
                if(this.currentLayoutType === 'pack'){
                    if(nodeData.depth === 1){
                        return nodeData.r > 18 ? null : 'none';
                    }
                    if(this.hoveredIndex === nodeData.data.itemData.index){
                        return null;
                    }
                    if(!hasSelection){
                        return 'none';
                    }
                    return this.selectedIndexSet.has(nodeData.data.itemData.index) ? null : 'none';
                }
                if(!hasSelection){
                    return 'none';
                }
                if(nodeData.depth === 1){
                    const hasMatchingLeaf = nodeData.leaves().some((leaf) => this.selectedIndexSet.has(leaf.data.itemData.index));
                    return hasMatchingLeaf ? null : 'none';
                }
                const isSelected = this.selectedIndexSet.has(nodeData.data.itemData.index);
                return isSelected ? null : 'none';
            });
    }

    renderHierarchy(visData, layoutType, controllerMethods){
        this.controllerMethods = controllerMethods;
        this.currentLayoutType = layoutType;

        const hierarchyData = this.buildHierarchyData(visData);
        const root = d3.hierarchy(hierarchyData)
            .sum((nodeData) => {
                // En mode pack, chaque communaute a le meme poids pour privilegier la lisibilite.
                if(layoutType === 'pack'){
                    return nodeData.children ? 0 : 1;
                }
                return nodeData.value || 0.01;
            })
            .sort((a, b) => b.value - a.value);

        // Nettoyage complet uniquement quand on change de layout.
        if(this.renderedLayoutType !== layoutType){
            this.chartG.selectAll('*').remove();
            this.renderedLayoutType = layoutType;
        }

        if(layoutType === 'pack'){
            this.renderPack(root);
        }else{
            this.renderTreemap(root);
        }

        this.applyNodeStyles();
    }

    clear = function(){
        d3.select(this.el).selectAll('*').remove();
    }
}

export default HierarchyD3;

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

class ScatterplotD3 {
    margin = {top: 40, right: 20, bottom: 60, left: 70};
    size;
    height;
    width;
    svg;
    plotG;
    defaultOpacity=0.65;
    transitionDuration=500;
    circleRadius = 4;
    xScale;
    yScale;
    regionColorScale;
    brush;
    brushG;
    currentData = [];
    currentXAttribute;
    currentYAttribute;
    selectedIndexSet = new Set();
    hoveredIndex = null;
    controllerMethods = null;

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
            .attr("class","svgG")
            .attr("transform", "translate(" + this.margin.left + "," + this.margin.top + ")");

        this.xScale = d3.scaleLinear().range([0,this.width]);
        this.yScale = d3.scaleLinear().range([this.height,0]);
        this.regionColorScale = d3.scaleOrdinal()
            .domain(["Northeast", "Midwest", "South", "West", "Unknown"])
            .range(["#ec4899", "#16a34a", "#f59e0b", "#2563eb", "#94a3b8"]);

        this.plotG = this.svg.append("g")
            .attr("class","plotG");

        this.svg.append("g")
            .attr("class","xAxisG")
            .attr("transform","translate(0,"+this.height+")");
        this.svg.append("g")
            .attr("class","yAxisG");

        this.svg.append("text")
            .attr("class", "xAxisLabel")
            .attr("x", this.width / 2)
            .attr("y", this.height + 45)
            .attr("text-anchor", "middle");

        this.svg.append("text")
            .attr("class", "yAxisLabel")
            .attr("x", -this.height / 2)
            .attr("y", -45)
            .attr("transform", "rotate(-90)")
            .attr("text-anchor", "middle");

        this.brush = d3.brush()
            .extent([[0, 0], [this.width, this.height]])
            .on("brush end", (event) => {
                if(!this.controllerMethods || !this.controllerMethods.handleOnBrush){
                    return;
                }
                const selection = event.selection;
                if(!selection){
                    this.controllerMethods.handleOnBrush([]);
                    return;
                }
                const [[x0, y0], [x1, y1]] = selection;
                const brushedItems = this.currentData.filter((item) => {
                    const x = this.xScale(item[this.currentXAttribute]);
                    const y = this.yScale(item[this.currentYAttribute]);
                    return Number.isFinite(x) && Number.isFinite(y) && x >= x0 && x <= x1 && y >= y0 && y <= y1;
                });
                this.controllerMethods.handleOnBrush(brushedItems);
            });

        this.brushG = this.svg.append("g")
            .attr("class","brushG")
            .call(this.brush);
    }

    updateMarkers(selection,xAttribute,yAttribute){
        selection
            .transition().duration(this.transitionDuration)
            .attr("transform", (item)=>{
                return "translate(" + this.xScale(item[xAttribute]) + "," + this.yScale(item[yAttribute]) + ")"
            });
    }

    highlightSelectedItems(selectedItems){
        this.selectedIndexSet = new Set(selectedItems.map((item) => item.index));
        this.applyMarkerStyles();
    }

    highlightHoveredItem(hoveredItem){
        this.hoveredIndex = hoveredItem ? hoveredItem.index : null;
        this.applyMarkerStyles();
    }

    getStateKey(item){
        if(item && item.state !== undefined && item.state !== null && item.state !== '?'){
            return String(item.state);
        }
        return 'Unknown';
    }

    getRegionFromStateKey(stateKey){
        return STATE_REGION_MAP[stateKey] ?? "Unknown";
    }

    getRegionColor(item){
        return this.regionColorScale(this.getRegionFromStateKey(this.getStateKey(item)));
    }

    applyMarkerStyles(){
        const hasSelection = this.selectedIndexSet.size > 0;
        this.plotG.selectAll(".markerG")
            .style("opacity", (item) => {
                const isSelected = this.selectedIndexSet.has(item.index);
                const isHovered = this.hoveredIndex === item.index;
                if(hasSelection){
                    return (isSelected || isHovered) ? 1 : 0.2;
                }
                return isHovered ? 1 : this.defaultOpacity;
            })
            .select(".markerCircle")
            .attr("fill", (item) => {
                const isSelected = this.selectedIndexSet.has(item.index);
                const isHovered = this.hoveredIndex === item.index;
                if(hasSelection && !isSelected && !isHovered){
                    return "#d9d9d9";
                }
                return this.getRegionColor(item);
            })
            .attr("stroke-width", (item) => {
                const isSelected = this.selectedIndexSet.has(item.index);
                const isHovered = this.hoveredIndex === item.index;
                return (isSelected || isHovered) ? 1 : 0;
            })
            .attr("stroke", (item) => {
                const isSelected = this.selectedIndexSet.has(item.index);
                const isHovered = this.hoveredIndex === item.index;
                return (isSelected || isHovered) ? "#111111" : "none";
            });
    }

    updateAxis = function(visData,xAttribute,yAttribute){
        const xExtent = d3.extent(visData, (item) => item[xAttribute]);
        const yExtent = d3.extent(visData, (item) => item[yAttribute]);

        if(xExtent[0] === undefined || xExtent[1] === undefined || yExtent[0] === undefined || yExtent[1] === undefined){
            this.xScale.domain([0, 1]);
            this.yScale.domain([0, 1]);
        }else{
            const xPadding = xExtent[0] === xExtent[1] ? 1 : (xExtent[1] - xExtent[0]) * 0.05;
            const yPadding = yExtent[0] === yExtent[1] ? 1 : (yExtent[1] - yExtent[0]) * 0.05;
            this.xScale.domain([xExtent[0] - xPadding, xExtent[1] + xPadding]).nice();
            this.yScale.domain([yExtent[0] - yPadding, yExtent[1] + yPadding]).nice();
        }

        this.svg.select(".xAxisG")
            .transition().duration(500)
            .call(d3.axisBottom(this.xScale));
        this.svg.select(".yAxisG")
            .transition().duration(500)
            .call(d3.axisLeft(this.yScale));

        this.svg.select(".xAxisLabel").text(xAttribute);
        this.svg.select(".yAxisLabel").text(yAttribute);
    }


    renderScatterplot = function (visData, xAttribute, yAttribute, controllerMethods){
        this.controllerMethods = controllerMethods;
        this.currentXAttribute = xAttribute;
        this.currentYAttribute = yAttribute;

        this.currentData = visData.filter((item) =>
            Number.isFinite(item[xAttribute]) && Number.isFinite(item[yAttribute])
        );

        this.updateAxis(this.currentData,xAttribute,yAttribute);

        this.plotG.selectAll(".markerG")
            .data(this.currentData,(itemData)=>itemData.index)
            .join(
                enter=>{
                    const itemG=enter.append("g")
                        .attr("class","markerG")
                        .style("opacity",this.defaultOpacity)
                        .on("click", (event,itemData)=>{
                            controllerMethods.handleOnClick(itemData);
                        })
                        .on("mouseenter", (event,itemData)=>{
                            controllerMethods.handleOnMouseEnter(itemData);
                        })
                        .on("mouseleave", ()=>{
                            controllerMethods.handleOnMouseLeave();
                        });

                    itemG.append("circle")
                        .attr("class","markerCircle")
                        .attr("r",this.circleRadius)
                        .attr("fill", (itemData) => this.getRegionColor(itemData))
                        .attr("stroke","none");

                    return this.updateMarkers(itemG,xAttribute,yAttribute);
                },
                update=>{
                    return this.updateMarkers(update,xAttribute,yAttribute)
                },
                exit =>{
                    exit.remove();
                }

            );

        this.applyMarkerStyles();
    }

    clear = function(){
        d3.select(this.el).selectAll("*").remove();
    }
}
export default ScatterplotD3;
